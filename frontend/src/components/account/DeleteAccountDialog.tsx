import React, { useRef } from 'react';
import ConfirmDialog from '@/components/account/ConfirmDialog';
import { useAction } from '@/components/account/useAction';
import TextField from '@/components/auth/TextField';
import PasswordField from '@/components/auth/PasswordField';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { AUTH_STRINGS } from '@/data/authStrings';
import { hasPassword, type AuthUser } from '@/lib/auth/authService';
import { deleteAccount } from '@/lib/auth/accountService';
import { useAuthForm } from '@/lib/auth/hooks';
import { validateRequired } from '@/lib/auth/validation';

const A = AUTH_STRINGS.account;
const S = A.delete;

type Props = {
  open: boolean;
  user: AuthUser;
  onClose: () => void;
  onDeleted: () => void;
};

const DeleteAccountDialog: React.FC<Props> = ({ open, user, onClose, onDeleted }) => {
  const action = useAction();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const withPassword = hasPassword(user);

  const { values, errors, set, blur, validateAll } = useAuthForm(
    { email: '', password: '' },
    {
      email: (v) =>
        v.trim().toLowerCase() === user.email.trim().toLowerCase() ? undefined : S.confirmMismatch,
      password: (v) => (withPassword ? validateRequired(v) : undefined),
    }
  );

  const close = () => {
    if (action.loading) return;
    set('email', '');
    set('password', '');
    action.reset();
    onClose();
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validateAll();
    if (invalid) {
      (invalid === 'email' ? emailRef : passwordRef).current?.focus();
      return;
    }
    await action.run(() => deleteAccount({ password: values.password, onDeleted }));
  };

  return (
    <ConfirmDialog open={open} title={S.title} tone="danger" busy={action.loading} onClose={close}>
      <p>{S.intro}</p>
      <ul className="list-disc space-y-1 pl-5 marker:text-red-500">
        {S.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p>{S.outro}</p>

      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <FormAlert tone="error" message={action.error} />
        <TextField
          ref={emailRef}
          label={S.confirmLabel(user.email)}
          name="confirm-email"
          type="email"
          autoComplete="off"
          autoCapitalize="none"
          value={values.email}
          onChange={(e) => set('email', e.target.value)}
          onBlur={() => blur('email')}
          error={errors.email}
          disabled={action.loading}
          required
        />
        {withPassword && (
          <PasswordField
            ref={passwordRef}
            label={S.passwordLabel}
            name="current-password"
            autoComplete="current-password"
            value={values.password}
            onChange={(e) => set('password', e.target.value)}
            onBlur={() => blur('password')}
            error={errors.password}
            disabled={action.loading}
            required
          />
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={action.loading}
            onClick={close}
            className="sm:w-auto"
          >
            {A.cancel}
          </Button>
          <Button type="submit" variant="danger" loading={action.loading} className="sm:w-auto">
            {S.submit}
          </Button>
        </div>
      </form>
    </ConfirmDialog>
  );
};

export default DeleteAccountDialog;
