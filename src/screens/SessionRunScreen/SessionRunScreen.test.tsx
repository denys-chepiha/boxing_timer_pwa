// Core
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
// Components
import { SessionRunScreen } from './SessionRunScreen';
// Repositories
import { runStateStorage } from '@/storage/runStateStorage';
import { sessionsStorage } from '@/storage/sessionsStorage';
import { defaultSettings, settingsStorage } from '@/storage/settingsStorage';
// Types
import type { Session } from '@/types/models';
// Utils
import { makeSession, renderWithProviders } from '@/test/utils';

afterEach(() => vi.useRealTimers());

async function openRun(session: Session, restored = false) {
  await settingsStorage.save({ ...defaultSettings, prepSeconds: 0 });
  await sessionsStorage.saveAll([session]);
  await act(async () => {
    renderWithProviders(
      <SessionRunScreen
        route={{ name: 'SessionRun', params: { sessionId: session.id, restored } }}
        navigation={{ navigate: vi.fn(), goBack: vi.fn() }}
      />,
    );
  });
}

const nextInstructions = () => within(screen.getByRole('region', { name: 'Upcoming round instructions' }));
const activeInstructions = () => within(screen.getByRole('region', { name: 'Current round instructions' }));

describe('Round instructions during recovery', () => {
  it('shows the next partner in the same group round, then the next logical round', async () => {
    await openRun(makeSession({
      trainingMode: 'group',
      rounds: 2,
      workSeconds: 2,
      restSeconds: 3,
      participants: [
        {
          id: 'one',
          description: 'Keep the lead hand high',
          entrants: [{ name: 'Bea' }, { name: 'Omar', description: 'Slip, then counter' }],
        },
        {
          id: 'two',
          description: 'Work the double jab',
          entrants: [{ name: 'Dani' }],
        },
      ],
    }));
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(activeInstructions().getByText('Keep the lead hand high')).toBeVisible();

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText('REST')).toBeVisible();
    expect(nextInstructions().getByText('Up next · Round 1')).toBeVisible();
    expect(nextInstructions().getByRole('heading', { name: 'Omar' })).toBeVisible();
    expect(nextInstructions().getByText('Slip, then counter')).toBeVisible();
    expect(screen.queryByText('Keep the lead hand high')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => vi.advanceTimersByTime(5000));
    expect(nextInstructions().getByText('Slip, then counter')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    act(() => vi.advanceTimersByTime(3000));
    expect(activeInstructions().getByText('Slip, then counter')).toBeVisible();

    act(() => vi.advanceTimersByTime(2000));
    expect(nextInstructions().getByText('Up next · Round 2')).toBeVisible();
    expect(nextInstructions().getByRole('heading', { name: 'Dani' })).toBeVisible();
    expect(nextInstructions().getByText('Work the double jab')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(nextInstructions().getByText('Work the double jab')).toBeVisible();
    act(() => vi.advanceTimersByTime(3000));
    expect(activeInstructions().getByText('Work the double jab')).toBeVisible();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('heading', { name: 'Session complete' })).toBeVisible();
    expect(screen.queryByText('Work the double jab')).not.toBeInTheDocument();
  });

  it('restores a paused break with both upcoming pair instructions and the overridden work time', async () => {
    const session = makeSession({
      rounds: 2,
      trainingMode: 'pair',
      description: 'Box from a high guard',
      participants: [
        { id: 'a', entrants: [{ name: 'A' }, { name: 'B' }], description: 'Past instruction' },
        {
          id: 'b',
          entrants: [{ name: 'Lee' }, { name: 'Jo', description: 'Hold pads' }],
          workSeconds: 75,
        },
      ],
    });
    await runStateStorage.save({
      sessionId: session.id,
      savedAt: Date.now(),
      snapshot: {
        status: 'paused', phase: 'rest', prepTargetPhase: 'work', currentRound: 1,
        remainingSeconds: 20, phaseDurationSeconds: 60, phaseStartedAt: null, elapsedBeforePauseSeconds: 40,
      },
    });
    await openRun(session, true);
    expect(screen.getByRole('timer')).toHaveTextContent('00:20');
    expect(nextInstructions().getByRole('heading', { name: 'Lee & Jo' })).toBeVisible();
    expect(nextInstructions().getByText('Lee:').parentElement).toHaveTextContent('Lee: Box from a high guard');
    expect(nextInstructions().getByText('Jo:').parentElement).toHaveTextContent('Jo: Hold pads');
    expect(nextInstructions().getByText('01:15 work')).toBeVisible();
    expect(screen.queryByText('Past instruction')).not.toBeInTheDocument();
  });

  it('previews explicit individual round notes and keeps a long saved note intact', async () => {
    const savedNote = 'Feint before the jab and move back into your stance. '.repeat(6).trim();
    await openRun(makeSession({
      rounds: 2,
      roundsConfig: [
        { workSeconds: 2, restSeconds: 10, description: 'Jab and move' },
        { workSeconds: 4, restSeconds: 0, description: savedNote },
      ],
    }));
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => vi.advanceTimersByTime(2000));
    expect(nextInstructions().getByRole('heading', { name: 'Round 2' })).toBeVisible();
    expect(nextInstructions().getByText(savedNote)).toBeVisible();
  });
});
