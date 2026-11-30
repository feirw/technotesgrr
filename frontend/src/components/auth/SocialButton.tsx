import React from 'react';
import { FcGoogle } from 'react-icons/fc';
import { FaApple } from 'react-icons/fa';
import { buttonClass } from '@/components/auth/Button';
import { AUTH_STRINGS } from '@/data/authStrings';
import type { SocialProvider } from '@/lib/auth/authService';

type Provider = SocialProvider;

const SocialButton: React.FC<{ provider: Provider; onClick: () => void; disabled?: boolean }> = ({
  provider,
  onClick,
  disabled,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={buttonClass('secondary', 'font-bold')}
  >
    {provider === 'google' ? (
      <FcGoogle className="h-5 w-5" aria-hidden />
    ) : (
      <FaApple className="h-5 w-5" aria-hidden />
    )}
    {AUTH_STRINGS.common[provider]}
  </button>
);

/** Google + Apple: το κλικ ξεκινά τη σύνδεση OAuth (βλ. `signInWithProvider`). */
export const SocialButtons: React.FC<{
  onSelect: (provider: Provider) => void;
  disabled?: boolean;
}> = ({ onSelect, disabled }) => (
  <div className="grid gap-3">
    <SocialButton provider="google" onClick={() => onSelect('google')} disabled={disabled} />
    <SocialButton provider="apple" onClick={() => onSelect('apple')} disabled={disabled} />
  </div>
);

export default SocialButton;
