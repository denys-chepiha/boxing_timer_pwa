// Core
import { memo, useLayoutEffect, useRef } from 'react';
// Types
import type { ResolvedRound } from '@/utils/rounds';
// Utils
import { formatSecondsToClock } from '@/utils/timeFormat';

type Props = {
  round: ResolvedRound;
  number: number;
  preview: boolean;
  afterWork?: string;
};

function instructionsFor(round: ResolvedRound): { name?: string; description: string }[] {
  if (!round.entrants?.length) {
    return round.description ? [{ description: round.description }] : [];
  }
  const first = round.entrants[0].description;
  if (round.entrants.every((entrant) => entrant.description === first)) {
    return first ? [{ description: first }] : [];
  }
  return round.entrants.flatMap(({ name, description }) => description ? [{ name, description }] : []);
}

export const RoundBrief = memo(({ round, number, preview, afterWork }: Props) => {
  const notes = instructionsFor(round);
  const bodyRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const text = notesRef.current;
    if (!body) return;
    body.scrollTop = 0;
    if (!text) return;

    const fit = () => {
      text.style.removeProperty('--fitted-note-size');
      if (!body.clientHeight || body.scrollHeight <= body.clientHeight) return;
      const preferred = parseFloat(getComputedStyle(text).fontSize);
      const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      let low = Math.min(preferred, rootSize * 1.05);
      let high = preferred;
      // Keep the largest readable size that fits the actual wrapped lines.
      // Very long saved notes keep their full text in the scrollable briefing.
      while (high - low >= 1) {
        const size = (low + high) / 2;
        text.style.setProperty('--fitted-note-size', `${size}px`);
        if (body.scrollHeight > body.clientHeight) high = size;
        else low = size;
      }
      text.style.setProperty('--fitted-note-size', `${low}px`);
    };

    fit();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fit);
    observer?.observe(body);
    document.fonts?.addEventListener('loadingdone', fit);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
    };
  }, [round]);
  const context = preview ? 'Up next' : 'On the clock';
  return (
    <section
      className="fight-brief"
      aria-label={preview ? 'Upcoming round instructions' : 'Current round instructions'}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="fight-brief__heading">
        <span>{context}{round.label ? ` · Round ${number}` : ''}</span>
        <span className="fight-brief__duration">{formatSecondsToClock(round.workSeconds)} work</span>
      </div>
      <div className="fight-brief__body" ref={bodyRef}>
        <h2 className="session-run-round-label">{round.label || `Round ${number}`}</h2>
        {notes.length > 0 ? (
          <div className="session-run-round-description" ref={notesRef}>
            {notes.map((note, index) => (
              <p key={index}>
                {note.name ? <strong>{note.name}: </strong> : null}
                <span>{note.description}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
      {afterWork ? (
        <div className="fight-brief__following"><span>Then</span> {afterWork}</div>
      ) : null}
    </section>
  );
});
