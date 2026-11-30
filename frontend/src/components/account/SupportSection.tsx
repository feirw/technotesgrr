import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bug, CircleHelp, LifeBuoy, MessageCircle, MessageSquareWarning } from 'lucide-react';
import Section from '@/components/account/Section';
import TextAreaField from '@/components/account/TextAreaField';
import { useAction } from '@/components/account/useAction';
import Button, { buttonClass } from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { AUTH_STRINGS } from '@/data/authStrings';
import {
  REPORT_MAX_LENGTH,
  REPORT_MIN_LENGTH,
  submitSupportReport,
  type SupportReportKind,
} from '@/lib/auth/accountService';
import { useAuthForm } from '@/lib/auth/hooks';
import { DISCORD_INVITE_URL } from '@/seo/siteMeta';

const A = AUTH_STRINGS.account;
const S = A.support;

const validateMessage = (v: string): string | undefined => {
  const length = v.trim().length;
  if (length < REPORT_MIN_LENGTH) return S.messageShort;
  if (length > REPORT_MAX_LENGTH) return S.messageLong;
  return undefined;
};

const SupportSection: React.FC = () => {
  const [kind, setKind] = useState<SupportReportKind | null>(null);
  const action = useAction();
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const { values, errors, set, blur, validateAll } = useAuthForm(
    { message: '' },
    { message: validateMessage }
  );

  const open = (next: SupportReportKind) => {
    action.reset();
    setKind(next);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kind) return;
    if (validateAll()) {
      messageRef.current?.focus();
      return;
    }
    const result = await action.run(
      () => submitSupportReport({ kind, message: values.message }),
      S.sent
    );
    if (result.ok) {
      set('message', '');
      setKind(null);
    }
  };

  const linkClass = buttonClass('secondary', 'justify-start text-left');

  return (
    <Section id="support" title={A.sections.support} description={S.description} icon={LifeBuoy}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/faq" className={linkClass}>
          <CircleHelp className="h-5 w-5 shrink-0 text-[#e06d88]" aria-hidden />
          <span className="flex flex-col">
            <span>{S.helpCenter}</span>
            <span className="text-xs font-semibold opacity-75">{S.helpCenterHint}</span>
          </span>
        </Link>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          <MessageCircle className="h-5 w-5 shrink-0 text-[#e06d88]" aria-hidden />
          <span className="flex flex-col">
            <span>{S.contact}</span>
            <span className="text-xs font-semibold opacity-75">{S.contactHint}</span>
          </span>
        </a>
        <Button
          type="button"
          variant="secondary"
          aria-pressed={kind === 'problem'}
          onClick={() => open('problem')}
          className="justify-start"
        >
          <MessageSquareWarning className="h-5 w-5 shrink-0 text-[#e06d88]" aria-hidden />
          {S.reportProblem}
        </Button>
        <Button
          type="button"
          variant="secondary"
          aria-pressed={kind === 'bug'}
          onClick={() => open('bug')}
          className="justify-start"
        >
          <Bug className="h-5 w-5 shrink-0 text-[#e06d88]" aria-hidden />
          {S.reportBug}
        </Button>
      </div>

      <FormAlert tone="success" message={action.notice} />

      {kind && (
        <form
          noValidate
          onSubmit={onSubmit}
          aria-label={kind === 'bug' ? S.reportTitleBug : S.reportTitleProblem}
          className="space-y-4 rounded-2xl border border-gray-200 p-4 dark:border-white/10"
        >
          <h3 className="text-base font-extrabold text-gray-900 dark:text-[#faf5ef]">
            {kind === 'bug' ? S.reportTitleBug : S.reportTitleProblem}
          </h3>
          <FormAlert tone="error" message={action.error} />
          <TextAreaField
            ref={messageRef}
            label={S.messageLabel}
            name="message"
            value={values.message}
            onChange={(e) => set('message', e.target.value)}
            onBlur={() => blur('message')}
            error={errors.message}
            hint={`${S.messageHint} (${values.message.trim().length}/${REPORT_MAX_LENGTH})`}
            disabled={action.loading}
            maxLength={REPORT_MAX_LENGTH + 200}
            required
          />
          <p className="text-xs text-gray-600 dark:text-gray-300">{S.loginNote}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" loading={action.loading} className="sm:w-auto">
              {S.send}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={action.loading}
              onClick={() => {
                setKind(null);
                action.reset();
              }}
              className="sm:w-auto"
            >
              {A.cancel}
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
};

export default SupportSection;
