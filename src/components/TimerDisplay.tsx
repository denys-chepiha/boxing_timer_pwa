// Core
import { memo } from 'react';
// Types
import type { TimerPhase } from '@/types/models';

type Props = {
  phase: TimerPhase;
  remainingSeconds: number;
  roundLabel: string;
  isCritical?: boolean;
  phaseProgress?: number;
  paused?: boolean;
};

const phaseLabel: Record<TimerPhase, string> = {
  prep: 'GET READY',
  work: 'WORK',
  rest: 'REST',
  finished: 'FINISHED',
};

const toClockText = (totalSeconds: number) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const parts = hours > 0 ? [hours, minutes, seconds] : [minutes, seconds];
  return parts.map((part) => String(part).padStart(2, '0')).join(':');
};

export const TimerDisplay = memo(({
  phase,
  remainingSeconds,
  roundLabel,
  isCritical = false,
  phaseProgress = 0,
  paused = false,
}: Props) => {
  const clock = toClockText(remainingSeconds);
  const percent = Math.round(Math.min(1, Math.max(0, phaseProgress)) * 100);
  return (
    <section className="fight-clock" data-critical={isCritical} aria-label="Interval timer">
      <div className="fight-clock__head">
        <span className="fight-clock__phase" role="status">{phaseLabel[phase]}</span>
        {paused ? <span className="fight-clock__paused">Paused</span> : null}
      </div>
      <div
        className="fight-clock__value"
        role="timer"
        aria-label="Time remaining"
        data-hours={clock.length > 5}
      >
        {clock}
      </div>
      <div className="fight-clock__foot">
        <div className="fight-clock__readout">
          <span>{roundLabel}</span><span>{percent}%</span>
        </div>
        <progress aria-label="Elapsed interval" value={percent} max={100} />
      </div>
    </section>
  );
});
