import React from 'react';
import { Download, Lock, Trash2 } from 'lucide-react';
import Section, { SubSection } from '@/components/account/Section';
import { useAction } from '@/components/account/useAction';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { AUTH_STRINGS } from '@/data/authStrings';
import { downloadJson, exportMyData } from '@/lib/auth/accountService';

const A = AUTH_STRINGS.account;
const S = A.privacy;

const PrivacySection: React.FC<{ onRequestDelete: () => void }> = ({ onRequestDelete }) => {
  const action = useAction();

  const onExport = () =>
    action.run(async () => {
      const data = await exportMyData();
      const day = new Date().toISOString().slice(0, 10);
      downloadJson(data, `technotesgr-dedomena-${day}.json`);
    }, S.exported);

  return (
    <Section id="privacy" title={A.sections.privacy} description={S.description} icon={Lock}>
      <SubSection title={S.storedTitle}>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-700 marker:text-[#e06d88] dark:text-gray-200">
          {S.stored.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </SubSection>

      <SubSection title={S.exportTitle}>
        <p className="text-sm text-gray-700 dark:text-gray-200">{S.exportBody}</p>
        <FormAlert tone="error" message={action.error} />
        <FormAlert tone="success" message={action.notice} />
        <Button
          type="button"
          variant="secondary"
          loading={action.loading}
          onClick={() => void onExport()}
          className="sm:w-auto"
        >
          <Download className="h-5 w-5" aria-hidden />
          {S.exportButton}
        </Button>
      </SubSection>

      <SubSection title={S.deleteTitle}>
        <p className="text-sm text-gray-700 dark:text-gray-200">{S.deleteBody}</p>
        <Button type="button" variant="danger" onClick={onRequestDelete} className="sm:w-auto">
          <Trash2 className="h-5 w-5" aria-hidden />
          {S.deleteButton}
        </Button>
      </SubSection>
    </Section>
  );
};

export default PrivacySection;
