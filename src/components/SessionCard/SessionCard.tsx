// Core
import { memo } from 'react';
// Components
import { IconButton } from '@/components/IconButton';
import { EditIcon, PlayIcon, TrashIcon } from '@/components/Icons';
import { PrimaryButton } from '@/components/PrimaryButton';
// Types
import type { Session } from '@/types/models';
// Styles
import './SessionCard.css';
// Utils
import { isUniformRounds, resolveRounds, sumRounds } from '@/utils/rounds';
import { formatSecondsToClock } from '@/utils/timeFormat';

type Props = {
  session: Session;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const categoryLabels = { boxing: 'Boxing', running: 'Running', custom: 'Custom' };

const SessionCardComponent = ({ session, onPress, onEdit, onDelete }: Props) => {
  const rounds = resolveRounds(session);
  const displayedRoundCount = session.participants?.length ?? rounds.length;
  const totalDuration = sumRounds(rounds).total;
  const uniform = isUniformRounds(rounds);
  const workValue = uniform ? formatSecondsToClock(rounds[0].workSeconds) : 'Varies';
  const restCandidates = rounds.filter((round) => round.restSeconds > 0);
  const restValue = uniform
    ? formatSecondsToClock(restCandidates[0]?.restSeconds ?? 0)
    : 'Varies';
  const participantNames = Array.from(
    new Set(
      session.participants?.flatMap((participant) =>
        participant.entrants.map((entrant) => entrant.name),
      ) ?? [],
    ),
  );

  return (
    <article className="session-card" data-category={session.category}>
      <button type="button" onClick={onPress} className="session-card__open">
        <div className="session-card__header">
          <div className="session-card__copy">
            <span className="session-card__badge">{categoryLabels[session.category]}</span>
            <h2 className="session-card__name">{session.name}</h2>
            <div className="session-card__summary">
              {displayedRoundCount} rounds - {formatSecondsToClock(totalDuration)}
            </div>
            {participantNames.length > 0 ? (
              <div className="session-card__people">{participantNames.join(', ')}</div>
            ) : null}
          </div>
        </div>

        <div className="session-card__metrics">
          <div className="session-card__metric">
            <span className="session-card__metric-label">Work</span>
            <span className="session-card__metric-value">{workValue}</span>
          </div>
          <div className="session-card__metric">
            <span className="session-card__metric-label">Rest</span>
            <span className="session-card__metric-value">{restValue}</span>
          </div>
          <div className="session-card__metric">
            <span className="session-card__metric-label">Total</span>
            <span className="session-card__metric-value">
              {formatSecondsToClock(totalDuration)}
            </span>
          </div>
        </div>
      </button>

      <footer className="session-card__footer">
        <PrimaryButton
          label="Start"
          icon={<PlayIcon />}
          onPress={onPress}
          size="sm"
          className="session-card__start"
        />
        <div className="session-card__actions">
          <IconButton ariaLabel="Edit" icon={<EditIcon />} onPress={onEdit} variant="ghost" />
          <IconButton
            ariaLabel="Delete"
            icon={<TrashIcon />}
            onPress={onDelete}
            variant="ghost"
          />
        </div>
      </footer>
    </article>
  );
};

export const SessionCard = memo(SessionCardComponent);
