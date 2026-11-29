// Core
import type { ReactNode } from 'react';
// Components
import { ChepioTechFooter } from '@/components/ChepioTechFooter/ChepioTechFooter';
// Styles
import './ScreenBody.css';

type Props = {
  label: string;
  contentClassName: string;
  children: ReactNode;
};

export function ScreenBody({ label, contentClassName, children }: Props) {
  return (
    <div className="screen-body scroll-area" role="region" aria-label={label} tabIndex={0}>
      <div className={contentClassName}>{children}</div>
      <ChepioTechFooter />
    </div>
  );
}
