import React, { useRef, useState } from 'react';
import { BadgeCheck, MailWarning, UserRound } from 'lucide-react';
import Section, { SubSection } from '@/components/account/Section';
import Avatar from '@/components/account/Avatar';
import { useAction } from '@/components/account/useAction';
import TextField from '@/components/auth/TextField';
import PasswordField from '@/components/auth/PasswordField';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { AUTH_STRINGS } from '@/data/authStrings';
import { hasPassword, type AuthUser } from '@/lib/auth/authService';
import {
  NAME_MAX_LENGTH,
  requestEmailChange,
  resendEmailChange,
  updateDisplayName,
} from '@/lib/auth/accountService';
import { formatDate } from '@/lib/auth/device';
import { useAuthForm } from '@/lib/auth/hooks';
import { validateEmail, validateName, validateRequired } from '@/lib/auth/validation';

const A = AUTH_STRINGS.account;
const S = A.profile;
const F = AUTH_STRINGS.fields;

const providerLabel = (provider: string): string =>
  (S.providers as Record<string, string>)[provider] ?? provider;

const Badge: React.FC<{ ok: boolean; children: React.ReactNode }> = ({ ok, children }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
      ok
        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
        : 'bg-amber-50 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200'
    }`}
  >
    {ok ? (
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
    ) : (
      <MailWarning className="h-3.5 w-3.5" aria-hidden />
    )}
    {children}
  </span>
);

const ProfileSection: React.FC<{ user: AuthUser }> = ({ user }) => {
  const nameAction = useAction();
  const emailAction = useAction();
  const pendingAction = useAction();
  const [editingEmail, setEditingEmail] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const needsPassword = hasPassword(user);

  const nameForm = useAuthForm(
    { name: user.name },
    {
      name: (v) =>
        validateName(v) ?? (v.trim().length > NAME_MAX_LENGTH ? S.nameTooLong : undefined),
    }
  );
  const emailForm = useAuthForm(
    { email: '', password: '' },
    {
      email: validateEmail,
      password: (v) => (needsPassword ? validateRequired(v) : undefined),
    }
  );

  const nameUnchanged = nameForm.values.name.trim() === user.name;

  const onSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameForm.validateAll()) {
      nameRef.current?.focus();
      return;
    }
    const result = await nameAction.run(() => updateDisplayName(nameForm.values.name), S.nameSaved);
    if (result.ok) nameForm.set('name', result.value);
  };

  const onChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = emailForm.validateAll();
    if (invalid) {
      (invalid === 'email' ? emailRef : passwordRef).current?.focus();
      return;
    }
    const email = emailForm.values.email.trim();
    const result = await emailAction.run(
      () => requestEmailChange({ email, password: emailForm.values.password }),
      S.emailChangeSent(email.toLowerCase())
    );
    if (result.ok) {
      emailForm.set('email', '');
      emailForm.set('password', '');
      setEditingEmail(false);
    }
  };

  const onResendPending = () =>
    user.pendingEmail
      ? pendingAction.run(() => resendEmailChange(user.pendingEmail as string), S.pendingResent)
      : Promise.resolve();

  const since = formatDate(user.createdAt);

  return (
    <Section id="profile" title={A.sections.profile} description={S.description} icon={UserRound}>
      <div className="flex items-center gap-4">
        <Avatar name={user.name} email={user.email} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-black text-gray-900 dark:text-[#faf5ef]">
            {user.name}
          </p>
          <p className="truncate text-sm text-gray-600 dark:text-gray-300">{user.email}</p>
        </div>
      </div>

      <dl className="divide-y divide-gray-200 rounded-2xl border border-gray-200 dark:divide-white/10 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <dt className="text-sm font-bold text-gray-600 dark:text-gray-300">{S.emailLabel}</dt>
          <dd className="flex min-w-0 flex-wrap items-center gap-2 font-semibold text-gray-900 dark:text-[#faf5ef]">
            <span className="truncate">{user.email}</span>
            <Badge ok={user.emailVerified}>{user.emailVerified ? A.verified : A.unverified}</Badge>
          </dd>
        </div>
        {since && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <dt className="text-sm font-bold text-gray-600 dark:text-gray-300">{S.memberSince}</dt>
            <dd className="font-semibold text-gray-900 dark:text-[#faf5ef]">{since}</dd>
          </div>
        )}
        {user.providers.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <dt className="text-sm font-bold text-gray-600 dark:text-gray-300">
              {S.signInMethods}
            </dt>
            <dd className="font-semibold text-gray-900 dark:text-[#faf5ef]">
              {user.providers.map(providerLabel).join(', ')}
            </dd>
          </div>
        )}
      </dl>

      <SubSection title={F.name}>
        <form noValidate onSubmit={onSaveName} className="space-y-4">
          <FormAlert tone="error" message={nameAction.error} />
          <FormAlert tone="success" message={nameAction.notice} />
          <TextField
            ref={nameRef}
            label={S.nameLabel}
            name="name"
            autoComplete="name"
            maxLength={NAME_MAX_LENGTH + 20}
            value={nameForm.values.name}
            onChange={(e) => nameForm.set('name', e.target.value)}
            onBlur={() => nameForm.blur('name')}
            error={nameForm.errors.name}
            disabled={nameAction.loading}
            required
          />
          <Button
            type="submit"
            loading={nameAction.loading}
            disabled={nameUnchanged}
            className="sm:w-auto"
          >
            {S.saveName}
          </Button>
        </form>
      </SubSection>

      <SubSection title={S.emailLabel}>
        {user.pendingEmail && (
          <div className="space-y-3">
            <FormAlert tone="info" message={S.emailPending(user.pendingEmail)} />
            <FormAlert tone="error" message={pendingAction.error} />
            <FormAlert tone="success" message={pendingAction.notice} />
            <Button
              type="button"
              variant="secondary"
              loading={pendingAction.loading}
              onClick={() => void onResendPending()}
              className="sm:w-auto"
            >
              {S.resendPending}
            </Button>
          </div>
        )}
        <FormAlert tone="success" message={emailAction.notice} />
        {editingEmail ? (
          <form noValidate onSubmit={onChangeEmail} className="space-y-4">
            <FormAlert tone="error" message={emailAction.error} />
            <TextField
              ref={emailRef}
              label={S.newEmail}
              name="new-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              value={emailForm.values.email}
              onChange={(e) => emailForm.set('email', e.target.value)}
              onBlur={() => emailForm.blur('email')}
              error={emailForm.errors.email}
              disabled={emailAction.loading}
              required
            />
            {needsPassword && (
              <PasswordField
                ref={passwordRef}
                label={S.passwordToConfirm}
                name="current-password"
                autoComplete="current-password"
                value={emailForm.values.password}
                onChange={(e) => emailForm.set('password', e.target.value)}
                onBlur={() => emailForm.blur('password')}
                error={emailForm.errors.password}
                disabled={emailAction.loading}
                required
              />
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" loading={emailAction.loading} className="sm:w-auto">
                {S.sendEmailChange}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={emailAction.loading}
                onClick={() => {
                  setEditingEmail(false);
                  emailAction.reset();
                }}
                className="sm:w-auto"
              >
                {A.cancel}
              </Button>
            </div>
          </form>
        ) : (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setEditingEmail(true)}
            className="sm:w-auto"
          >
            {S.changeEmail}
          </Button>
        )}
      </SubSection>
    </Section>
  );
};

export default ProfileSection;
