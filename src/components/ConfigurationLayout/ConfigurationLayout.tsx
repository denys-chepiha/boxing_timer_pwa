// Core
import type { ReactNode } from 'react';
// Components
import { BoxTimerMark } from '@/components/BoxTimerMark/BoxTimerMark';
import { IconButton } from '@/components/IconButton';
import { ArrowLeftIcon } from '@/components/Icons';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenBody } from '@/components/ScreenBody/ScreenBody';
// Styles
import './ConfigurationLayout.css';

type Props = {
  title: string;
  backLabel: string;
  saveLabel: string;
  onBack: () => void;
  onSave: () => void;
  children: ReactNode;
};

export const ConfigurationLayout = ({ title, backLabel, saveLabel, onBack, onSave, children }: Props) => (
  <main className="configuration-screen app-shell screen-enter">
    <header className="configuration-header">
      <div className="configuration-header__bar">
        <BoxTimerMark />
        <IconButton ariaLabel={backLabel} icon={<ArrowLeftIcon />} onPress={onBack} />
        <h1>{title}</h1>
        <PrimaryButton label={saveLabel} onPress={onSave} size="sm" />
      </div>
    </header>
    <ScreenBody label={title} contentClassName="configuration-body">{children}</ScreenBody>
  </main>
);
