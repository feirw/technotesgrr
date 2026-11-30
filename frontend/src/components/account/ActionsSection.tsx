import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Settings2, Trash2 } from 'lucide-react';
import Section from '@/components/account/Section';
import ConfirmDialog from '@/components/account/ConfirmDialog';
import { useAction } from '@/components/account/useAction';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { AUTH_STRINGS } from '@/data/authStrings';
import { logout } from '@/lib/auth/authService';
import { signOutEverywhere } from '@/lib/auth/accountService';

const A = AUTH_STRINGS.account;
const S = A.actions;

const ActionsSection: React.FC<{ onRequestDelete: () => void }> = ({ onRequestDelete }) => {
  const navigate = useNavigate();
  const logoutAction = useAction();
  const everywhereAction = useAction();
  const [confirmAll, setConfirmAll] = useState(false);

  const onLogout = async () => {
    const result = await logoutAction.run(logout);
    if (result.ok) navigate('/', { replace: true });
  };

  const onLogoutAll = async () => {
    const result = await everywhereAction.run(signOutEverywhere);
    if (result.ok) {
      setConfirmAll(false);
      navigate('/', { replace: true });
    }
  };

  return (
    <Section
      id="actions"
      title={A.sections.actions}
      description={S.description}
      icon={Settings2}
      tone="danger"
    >
      <FormAlert tone="error" message={logoutAction.error} />
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button
          type="button"
          variant="secondary"
          loading={logoutAction.loading}
          onClick={() => void onLogout()}
          className="sm:w-auto"
        >
          <LogOut className="h-5 w-5" aria-hidden />
          {S.logout}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            everywhereAction.reset();
            setConfirmAll(true);
          }}
          className="sm:w-auto"
        >
          {S.logoutAll}
        </Button>
        <Button type="button" variant="danger" onClick={onRequestDelete} className="sm:w-auto">
          <Trash2 className="h-5 w-5" aria-hidden />
          {S.delete}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmAll}
        title={S.logoutAllTitle}
        busy={everywhereAction.loading}
        onClose={() => setConfirmAll(false)}
      >
        <p>{S.logoutAllBody}</p>
        <FormAlert tone="error" message={everywhereAction.error} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={everywhereAction.loading}
            onClick={() => setConfirmAll(false)}
            className="sm:w-auto"
          >
            {A.cancel}
          </Button>
          <Button
            type="button"
            loading={everywhereAction.loading}
            onClick={() => void onLogoutAll()}
            className="sm:w-auto"
          >
            {S.logoutAllConfirm}
          </Button>
        </div>
      </ConfirmDialog>
    </Section>
  );
};

export default ActionsSection;
