// Core
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// App
import { useSessions } from '@/app/SessionsProvider';

// Components
import { BoxTimerMark } from '@/components/BoxTimerMark/BoxTimerMark';
import { IconButton } from '@/components/IconButton';
import {
  ArrowLeftIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  SkipForwardIcon,
  StopIcon,
} from '@/components/Icons';
import { PrimaryButton } from '@/components/PrimaryButton';
import { RoundTiles } from '@/components/RoundTiles';
import { TimerDisplay } from '@/components/TimerDisplay';
import { RoundBrief } from './RoundBrief';

// Hooks
import { useKeepAwake } from '@/hooks/useKeepAwake';
import { useRunAudio } from '@/hooks/useRunAudio';
import { useTimerEngine } from '@/hooks/useTimerEngine';

// Engine
import { buildAudioTimeline, TimerSnapshot } from '@/engine/timerEngine';

// Navigation
import { ScreenProps, useIsFocused } from '@/navigation/RootNavigator';

// Storage
import { runStateStorage } from '@/storage/runStateStorage';
import { defaultSettings, settingsStorage } from '@/storage/settingsStorage';

// Styles
import './SessionRunScreen.css';

// Utils
import { resolveRounds } from '@/utils/rounds';
import { formatSecondsToClock } from '@/utils/timeFormat';

const vibrate = (durationMs: number) => {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Vibration unsupported / blocked — ignore.
    }
  }
};

export const SessionRunScreen = ({ route, navigation }: ScreenProps<'SessionRun'>) => {
  const { getById, isLoading } = useSessions();
  const isFocused = useIsFocused('SessionRun');

  const session = getById(route.params.sessionId);

  // A session restored after the PWA was reloaded resumes from its saved state.
  const restoredSnapshot = useMemo<TimerSnapshot | null>(() => {
    if (!route.params.restored) {
      return null;
    }
    const saved = runStateStorage.read();
    return saved && saved.sessionId === route.params.sessionId ? saved.snapshot : null;
  }, [route.params.restored, route.params.sessionId]);

  const [prepSeconds, setPrepSeconds] = useState(defaultSettings.prepSeconds);
  const [keepAwakeEnabled, setKeepAwakeEnabled] = useState(defaultSettings.keepScreenAwake);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const settings = await settingsStorage.get();
      if (!mounted) {
        return;
      }
      setPrepSeconds(settings.prepSeconds);
      setKeepAwakeEnabled(settings.keepScreenAwake);
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  const rounds = useMemo(
    () =>
      resolveRounds({
        rounds: session?.rounds ?? 1,
        workSeconds: session?.workSeconds ?? 1,
        restSeconds: session?.restSeconds ?? 1,
        roundsConfig: session?.roundsConfig,
        description: session?.description,
        participants: session?.participants,
        trainingMode: session?.trainingMode,
      }),
    [
      session?.restSeconds,
      session?.rounds,
      session?.workSeconds,
      session?.roundsConfig,
      session?.description,
      session?.participants,
      session?.trainingMode,
    ],
  );

  const config = useMemo(() => ({ rounds, prepSeconds }), [rounds, prepSeconds]);

  const engine = useTimerEngine({
    config,
    initialSnapshot: restoredSnapshot,
    // Hold a restored session steady until the real session/config has loaded so
    // it can't false-advance against the placeholder fallback config.
    ticking: !!session && !isLoading,
    onEvent: (event) => {
      // Audio is scheduled ahead by useRunAudio; here we only add a haptic cue
      // (best-effort, foreground only).
      if (event.type === 'phase_started') {
        vibrate(180);
      }
    },
  });

  // Latest snapshot + config for building the audio timeline on demand.
  const timelineSnapshot: TimerSnapshot = {
    status: engine.status,
    phase: engine.phase,
    prepTargetPhase: engine.prepTargetPhase,
    currentRound: engine.currentRound,
    remainingSeconds: engine.remainingSeconds,
    phaseStartedAt: engine.phaseStartedAt,
    phaseDurationSeconds: engine.phaseDurationSeconds,
    elapsedBeforePauseSeconds: engine.elapsedBeforePauseSeconds,
  };
  const snapshotRef = useRef(timelineSnapshot);
  snapshotRef.current = timelineSnapshot;
  const configRef = useRef(config);
  configRef.current = config;
  const getTimeline = useCallback(() => buildAudioTimeline(snapshotRef.current, configRef.current), []);

  // Identifies the current timeline so the audio schedule re-anchors when it
  // genuinely changes (engine action, phase boundary, sound, or a restored
  // session's config arriving). It deliberately does NOT include the per-100ms
  // countdown, so a locked screen — where the JS interval is frozen — keeps the
  // already-scheduled cues instead of churning.
  const audioRevision = [
    engine.runEpoch,
    session ? 'ready' : 'wait',
    session?.soundId ?? '',
    engine.phase,
    engine.currentRound,
    engine.phaseStartedAt ?? 0,
  ].join(':');

  useRunAudio({
    enabled: isFocused && !!session,
    status: engine.status,
    soundId: session?.soundId ?? defaultSettings.defaultSoundId,
    revision: audioRevision,
    getTimeline,
  });

  // Persist an in-progress run so a PWA reload (e.g. after the phone was locked
  // and the app evicted from memory) resumes instead of dropping to the menu.
  useEffect(() => {
    if (!session) {
      return;
    }
    if (engine.status === 'running' || engine.status === 'paused') {
      void runStateStorage.save({
        sessionId: session.id,
        snapshot: snapshotRef.current,
        savedAt: Date.now(),
      });
    } else {
      void runStateStorage.clear();
    }
  }, [session, engine.status, engine.phase, engine.currentRound, engine.phaseStartedAt]);

  const handleBack = useCallback(() => {
    void runStateStorage.clear();
    navigation.goBack();
  }, [navigation]);

  useKeepAwake(
    isFocused &&
      keepAwakeEnabled &&
      (engine.status === 'running' || engine.status === 'paused'),
  );

  const isCriticalCountdown =
    engine.status === 'running' &&
    (engine.phase === 'work' || engine.phase === 'rest') &&
    engine.remainingSeconds <= 10 &&
    engine.remainingSeconds > 0;
  if (!session) {
    return (
      <main className="fight-timer-empty">
        <p>{isLoading ? 'Loading…' : 'Session not found'}</p>
        {!isLoading ? <PrimaryButton label="Back" onPress={handleBack} /> : null}
      </main>
    );
  }

  const currentRound = rounds[engine.currentRound - 1];
  const roundNumber = currentRound?.groupRound ?? engine.currentRound;
  const roundCount = currentRound?.groupRoundCount ?? rounds.length;
  const readyForRest = engine.phase === 'prep' && engine.prepTargetPhase === 'rest';
  const readyToFinish = engine.phase === 'prep' && engine.prepTargetPhase === 'finished';
  // Recovery belongs to the interval that just ended. Its briefing belongs to
  // the following interval, which can be another partner in the same round.
  const previewNext = engine.phase === 'rest' || readyForRest;
  const briefInterval = engine.currentRound + (previewNext ? 1 : 0);
  const briefRound = rounds[briefInterval - 1];
  const isFinished = engine.status === 'finished';
  const roundLabel = `Round ${roundNumber} / ${roundCount}${
    currentRound?.partnerCount && currentRound.partnerCount > 1
      ? ` · Partner ${currentRound.partnerPosition} / ${currentRound.partnerCount}`
      : ''
  }`;
  const phaseProgress = engine.phaseDurationSeconds > 0
    ? 1 - engine.remainingSeconds / engine.phaseDurationSeconds
    : isFinished ? 1 : 0;
  const canSkip = engine.status === 'running' || engine.status === 'paused';
  const actions = {
    idle: { label: 'Start', icon: <PlayIcon />, onPress: engine.start },
    running: { label: 'Pause', icon: <PauseIcon />, onPress: engine.pause },
    paused: { label: 'Resume', icon: <PlayIcon />, onPress: engine.resume },
    finished: { label: 'Repeat', icon: <RepeatIcon />, onPress: engine.repeat },
  };
  const nextInterval = rounds[engine.currentRound];
  const afterWork = currentRound?.restSeconds
    ? `Rest · ${formatSecondsToClock(currentRound.restSeconds)}`
    : nextInterval
      ? `${nextInterval.label || `Round ${nextInterval.groupRound ?? engine.currentRound + 1}`} · ${formatSecondsToClock(nextInterval.workSeconds)}`
      : 'Finish';

  return (
    <main className="fight-timer" data-phase={engine.phase} data-status={engine.status}>
      <header className="fight-timer__header">
        <BoxTimerMark />
        <IconButton ariaLabel="Back" icon={<ArrowLeftIcon />} onPress={handleBack} />
        <h1>{session.name}</h1>
        <span className="fight-timer__live">LIVE SESSION</span>
      </header>

      <div className="fight-timer__board">
        <TimerDisplay
          phase={engine.phase}
          remainingSeconds={engine.remainingSeconds}
          roundLabel={roundLabel}
          isCritical={isCriticalCountdown}
          phaseProgress={phaseProgress}
          paused={engine.status === 'paused'}
        />
        {isFinished || readyToFinish || !briefRound ? (
          <section className="fight-brief fight-brief--finish">
            <h2>{isFinished ? 'Session complete' : 'Up next · Finish'}</h2>
            {isFinished ? <p>{roundCount} {roundCount === 1 ? 'round' : 'rounds'} completed</p> : null}
          </section>
        ) : (
          <RoundBrief
            round={briefRound}
            number={briefRound.groupRound ?? briefInterval}
            preview={previewNext || engine.phase === 'prep' || engine.status === 'idle'}
            afterWork={engine.phase === 'work' && engine.status !== 'idle' ? afterWork : undefined}
          />
        )}
      </div>

      {rounds.length > 1 ? (
        <nav className="fight-timer__rounds" aria-label="Round selection">
          <RoundTiles rounds={rounds} currentRound={engine.currentRound} onSelect={engine.goToRound} />
        </nav>
      ) : null}

      <div className="fight-timer__controls" role="group" aria-label="Timer controls">
        <PrimaryButton label="Stop" icon={<StopIcon />} variant="secondary" onPress={engine.reset} />
        {canSkip && (engine.phase === 'work' || engine.phase === 'rest') ? (
          <PrimaryButton
            label="Skip"
            icon={<SkipForwardIcon />}
            variant="secondary"
            onPress={engine.phase === 'rest' ? engine.skipRest : engine.skipRound}
          />
        ) : null}
        <PrimaryButton {...actions[engine.status]} size="lg" />
      </div>
    </main>
  );
};
