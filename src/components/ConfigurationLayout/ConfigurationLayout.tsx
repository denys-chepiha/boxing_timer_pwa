// Core
import type { ReactNode } from 'react';
// Components
import { BoxTimerMark } from '@/components/BoxTimerMark/BoxTimerMark';
import { IconButton } from '@/components/IconButton';
import { ArrowLeftIcon } from '@/components/Icons';
import { PrimaryButton } from '@/components/PrimaryButton';
// Styles
import './ConfigurationLayout.css';

type Props = {
  title: string;
  backLabel: string;
  saveLabel: string;
  onBack: () => void;
  onSave: () => void;
  fields?: ReactNode;
  children: ReactNode;
};

export const ConfigurationLayout = ({ title, backLabel, saveLabel, onBack, onSave, fields, children }: Props) => (
  <main className="configuration-screen app-shell screen-enter">
    <header className="configuration-header">
      <div className="configuration-header__bar">
        <BoxTimerMark />
        <IconButton ariaLabel={backLabel} icon={<ArrowLeftIcon />} onPress={onBack} />
        <h1>{title}</h1>
        <PrimaryButton label={saveLabel} onPress={onSave} size="sm" />
      </div>
      {fields}
    </header>
    <div className="configuration-body scroll-area">{children}</div>
  </main>
);
