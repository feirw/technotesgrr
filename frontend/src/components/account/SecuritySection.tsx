import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Laptop,
  Loader2,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
} from 'lucide-react';
import Section, { SubSection } from '@/components/account/Section';
import { useAction } from '@/components/account/useAction';
import PasswordField from '@/components/auth/PasswordField';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { AUTH_STRINGS } from '@/data/authStrings';
import { hasPassword, type AuthUser } from '@/lib/auth/authService';
import {
  changePassword,
  listSessions,
  revokeSession,
  sendSetPasswordEmail,
  signOutOtherSessions,
  type UserSession,
} from '@/lib/auth/accountService';
import { describeDevice, formatDateTime } from '@/lib/auth/device';
import { useAuthForm } from '@/lib/auth/hooks';
import { validateConfirm, validateStrongPassword, validateRequired } from '@/lib/auth/validation';

const A = AUTH_STRINGS.account;
const S = A.security;
const F = AUTH_STRINGS.fields;

const isMobileUa = (ua: string | null) => Boolean(ua && /iPhone|iPad|Android|Mobile/i.test(ua));

const PasswordForm: React.FC<{ onChanged: () => void }> = ({ onChanged }) => {
  const action = useAction();
  const currentRef = useRef<HTMLInputElement>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const { values, errors, set, blur, validateAll } = useAuthForm(
    { current: '', next: '', confirm: '' },
    {
      current: validateRequired,
      next: validateStrongPassword,
      confirm: (v, all) => validateConfirm(v, all.next),
    }
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validateAll();
    if (invalid) {
      (invalid === 'current'
        ? currentRef
        : invalid === 'next'
          ? newRef
          : confirmRef
      ).current?.focus();
      return;
    }
    const result = await action.run(
      () => changePassword({ current: values.current, next: values.next }),
      S.passwordChanged
    );
    if (result.ok) {
      set('current', '');
      set('next', '');
      set('confirm', '');
      onChanged();
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <FormAlert tone="error" message={action.error} />
      <FormAlert tone="success" message={action.notice} />
      <PasswordField
        ref={currentRef}
        label={S.currentPassword}
        name="current-password"
        autoComplete="current-password"
        value={values.current}
        onChange={(e) => set('current', e.target.value)}
        onBlur={() => blur('current')}
        error={errors.current}
        disabled={action.loading}
        required
      />
      <PasswordField
        ref={newRef}
        label={F.newPassword}
        name="new-password"
        autoComplete="new-password"
        value={values.next}
        onChange={(e) => set('next', e.target.value)}
        onBlur={() => blur('next')}
        error={errors.next}
        disabled={action.loading}
        showStrength
        required
      />
      <PasswordField
        ref={confirmRef}
        label={F.confirmPassword}
        name="confirm-password"
        autoComplete="new-password"
        value={values.confirm}
        onChange={(e) => set('confirm', e.target.value)}
        onBlur={() => blur('confirm')}
        error={errors.confirm}
        disabled={action.loading}
        required
      />
      <Button type="submit" loading={action.loading} className="sm:w-auto">
        {S.submitPassword}
      </Button>
    </form>
  );
};

const SetPasswordBlock: React.FC<{ email: string }> = ({ email }) => {
  const action = useAction();
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-700 dark:text-gray-200">{S.noPasswordBody}</p>
      <FormAlert tone="error" message={action.error} />
      <FormAlert tone="success" message={action.notice} />
      <Button
        type="button"
        variant="secondary"
        loading={action.loading}
        onClick={() => void action.run(() => sendSetPasswordEmail(email), S.setPasswordSent(email))}
        className="sm:w-auto"
      >
        {S.setPassword}
      </Button>
    </div>
  );
};

type SessionsState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; sessions: UserSession[] };

const SessionsBlock: React.FC<{ reloadKey: number; onCount: (n: number) => void }> = ({
  reloadKey,
  onCount,
}) => {
  const [state, setState] = useState<SessionsState>({ status: 'loading' });
  const action = useAction();
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const sessions = await listSessions();
      setState({ status: 'ready', sessions });
      onCount(sessions.length);
    } catch {
      setState({ status: 'error' });
    }
  }, [onCount]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const sessions = state.status === 'ready' ? state.sessions : [];
  const others = sessions.filter((s) => !s.isCurrent);

  const onRevoke = async (id: string) => {
    setBusyId(id);
    const result = await action.run(() => revokeSession(id), S.signedOutSession);
    setBusyId(null);
    if (result.ok) await load();
  };

  const onSignOutOthers = async () => {
    const result = await action.run(() => signOutOtherSessions(), S.signedOutOthers);
    if (result.ok) await load();
  };

  if (state.status === 'loading') {
    return (
      <div
        className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"
        role="status"
      >
        <Loader2 className="h-4 w-4 animate-spin text-[#e06d88]" aria-hidden />
        {S.sessionsLoading}
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="space-y-3">
        <FormAlert tone="error" message={S.sessionsError} />
        <Button type="button" variant="secondary" onClick={() => void load()} className="sm:w-auto">
          {S.retry}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <FormAlert tone="error" message={action.error} />
      <FormAlert tone="success" message={action.notice} />
      <ul className="divide-y divide-gray-200 rounded-2xl border border-gray-200 dark:divide-white/10 dark:border-white/10">
        {sessions.map((session) => {
          const Icon = isMobileUa(session.userAgent) ? Smartphone : Laptop;
          const active = formatDateTime(session.lastActiveAt);
          return (
            <li key={session.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Icon className="h-5 w-5 shrink-0 text-[#e06d88] dark:text-coral-light" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-bold text-gray-900 dark:text-[#faf5ef]">
                  {describeDevice(session.userAgent)}
                  {session.isCurrent && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                      {S.thisDevice}
                    </span>
                  )}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {[session.ip, active && `${S.lastActive}: ${active}`].filter(Boolean).join(' · ')}
                </p>
              </div>
              {!session.isCurrent && (
                <Button
                  type="button"
                  variant="secondary"
                  loading={busyId === session.id}
                  disabled={action.loading}
                  onClick={() => void onRevoke(session.id)}
                  className="min-h-10 px-4 py-2 text-sm sm:w-auto"
                >
                  {S.signOutSession}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {others.length > 0 ? (
        <Button
          type="button"
          variant="secondary"
          loading={action.loading && busyId === null}
          disabled={busyId !== null}
          onClick={() => void onSignOutOthers()}
          className="sm:w-auto"
        >
          {S.signOutOthers}
        </Button>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300">{S.noOtherSessions}</p>
      )}
    </div>
  );
};

const Tip: React.FC<{ ok: boolean; children: React.ReactNode }> = ({ ok, children }) => (
  <li className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-200">
    {ok ? (
      <CheckCircle2
        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300"
        aria-hidden
      />
    ) : (
      <TriangleAlert
        className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300"
        aria-hidden
      />
    )}
    <span>{children}</span>
  </li>
);

const SecuritySection: React.FC<{ user: AuthUser }> = ({ user }) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [sessionCount, setSessionCount] = useState<number | null>(null);
  const withPassword = hasPassword(user);
  const lastSignIn = formatDateTime(user.lastSignInAt) ?? S.unknownDate;

  return (
    <Section
      id="security"
      title={A.sections.security}
      description={S.description}
      icon={ShieldCheck}
    >
      <p className="text-sm text-gray-700 dark:text-gray-200">
        <span className="font-bold">{S.lastSignIn}:</span> {lastSignIn}
      </p>

      <SubSection title={withPassword ? S.passwordTitle : S.noPasswordTitle}>
        {withPassword ? (
          <PasswordForm onChanged={() => setReloadKey((k) => k + 1)} />
        ) : (
          <SetPasswordBlock email={user.email} />
        )}
      </SubSection>

      <SubSection title={S.sessionsTitle}>
        <SessionsBlock reloadKey={reloadKey} onCount={setSessionCount} />
      </SubSection>

      <SubSection title={S.recommendationsTitle}>
        <ul className="space-y-2">
          <Tip ok={user.emailVerified}>
            {user.emailVerified ? S.tips.verifiedEmail : S.tips.unverifiedEmail}
          </Tip>
          <Tip ok={withPassword}>{withPassword ? S.tips.hasPassword : S.tips.noPassword}</Tip>
          {sessionCount !== null && sessionCount > 2 && (
            <Tip ok={false}>{S.tips.manyDevices(sessionCount)}</Tip>
          )}
          <Tip ok>{S.tips.unique}</Tip>
        </ul>
      </SubSection>
    </Section>
  );
};

export default SecuritySection;
