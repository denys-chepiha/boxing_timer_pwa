// Core
import { useEffect, useMemo, useState } from 'react';

// App
import { useSessions } from '@/app/SessionsProvider';

// Components
import { ConfigurationLayout } from '@/components/ConfigurationLayout/ConfigurationLayout';
import { CheckIcon, ChevronDownIcon, CopyIcon } from '@/components/Icons';
import { InstructionField } from '@/components/InstructionField/InstructionField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SessionDetailsPanel } from '@/components/SessionDetailsPanel';
import { TimeWheelField } from '@/components/TimeWheelField';
import { TrainingTypeSheet } from '@/components/TrainingTypeSheet/TrainingTypeSheet';

// Hooks
import { TimingMode, useRoundsConfig } from '@/hooks/useRoundsConfig/useRoundsConfig';
import { soundOptions, useSound } from '@/hooks/useSound';

// Navigation
import { ScreenProps } from '@/navigation/RootNavigator';

// Storage
import { rosterStorage } from '@/storage/rosterStorage';
import { settingsStorage } from '@/storage/settingsStorage';

// Types
import { Session, SessionCategory, SoundId } from '@/types/models';

// Utils
import { copyToClipboard } from '@/utils/clipboard';
import { cleanInstruction } from '@/utils/instructions';
import { notify } from '@/utils/dialog';
import { formatSecondsToClock } from '@/utils/timeFormat';
// Consts
import { INSTRUCTION_LIMIT, plainTextInputProps } from '@/consts/forms';
// Styles
import './SessionEditorScreen.css';

const instructionsFor = (session?: Pick<Session, 'description' | 'roundsConfig' | 'participants'>) => [
  session?.description,
  ...(session?.roundsConfig ?? []).map((round) => round.description),
  ...(session?.participants ?? []).flatMap((round) => [round.description, ...round.entrants.map((partner) => partner.description)]),
];

const categoryOptions: { label: string; value: SessionCategory }[] = [
  { label: 'Boxing', value: 'boxing' },
  { label: 'Running', value: 'running' },
  { label: 'Custom', value: 'custom' },
];

const timingModeOptions: { label: string; value: TimingMode }[] = [
  { label: 'Same for all', value: 'uniform' },
  { label: 'Per round', value: 'custom' },
  { label: 'Group Training', value: 'group' },
  { label: 'Pair Training', value: 'pair' },
];

const soundLabel = (label: string) =>
  label
    .replace('Boxing Gong (Default)', 'Boxing')
    .replace('Classic Gong', 'Classic')
    .replace('Gong (Legacy)', 'Gong');

export const SessionEditorScreen = ({ navigation, route }: ScreenProps<'SessionEditor'>) => {
  const { createSession, updateSession, getById } = useSessions();
  const { play } = useSound();

  const current = useMemo(() => {
    if (!route.params?.sessionId) {
      return undefined;
    }
    return getById(route.params.sessionId);
  }, [getById, route.params?.sessionId]);

  const [name, setName] = useState(current?.name ?? '');
  const [category, setCategory] = useState<SessionCategory>(
    current?.category ?? route.params?.category ?? 'boxing',
  );
  const [soundId, setSoundId] = useState<SoundId>(current?.soundId ?? 'boxing-gong');
  const [description, setDescription] = useState(current?.description ?? '');
  const [roster, setRoster] = useState<string[]>([]);
  const [typeSheetOpen, setTypeSheetOpen] = useState(false);
  const [copiedRoundIndex, setCopiedRoundIndex] = useState<number | null>(null);

  const training = useRoundsConfig(current);

  useEffect(() => {
    if (current) {
      return;
    }

    let mounted = true;

    const loadDefaultSound = async () => {
      const settings = await settingsStorage.get();
      if (!mounted) {
        return;
      }
      setSoundId(settings.defaultSoundId);
    };

    void loadDefaultSound();

    return () => {
      mounted = false;
    };
  }, [current]);

  useEffect(() => {
    let mounted = true;

    const loadRoster = async () => {
      const names = await rosterStorage.getAll();
      if (mounted) {
        setRoster(names);
      }
    };

    void loadRoster();

    return () => {
      mounted = false;
    };
  }, []);

  const rosterOptionsFor = (participantId: string, currentName: string) => {
    const currentKey = currentName.trim().toLowerCase();
    const usedNames = training.usedNamesForParticipant(participantId);
    return roster.filter(
      (savedName) =>
        savedName.toLowerCase() === currentKey ||
        !usedNames.has(savedName.toLowerCase()),
    );
  };

  const handleModeChange = (next: TimingMode) => {
    training.setMode(next);
  };

  const handleCopyRoundDescription = async (index: number) => {
    const text = training.roundList[index]?.description?.trim();
    if (!text) {
      return;
    }
    if (!(await copyToClipboard(text))) {
      return;
    }
    setCopiedRoundIndex(index);
    window.setTimeout(() => {
      setCopiedRoundIndex((current) => (current === index ? null : current));
    }, 1500);
  };

  const persist = async (draft: Parameters<typeof createSession>[0]) => {
    const savedNotes = new Set(instructionsFor(current));
    if (instructionsFor(draft).some((note) => note && note.length > INSTRUCTION_LIMIT && !savedNotes.has(note))) {
      notify(`Shorten edited instructions to ${INSTRUCTION_LIMIT} characters before saving.`);
      return;
    }
    if (current) {
      await updateSession(current.id, draft);
    } else {
      await createSession(draft);
    }
    navigation.goBack();
  };

  const save = async () => {
    if (!name.trim()) {
      notify('Name is required');
      return;
    }

    const trimmedDescription = cleanInstruction(description);

    if (training.mode === 'group' || training.mode === 'pair') {
      if (
        training.mode === 'group' &&
        training.participants.some(
          (participant) => !participant.description?.trim(),
        )
      ) {
        notify('Add workout instructions to every group round');
        return;
      }

      const cleanedParticipants = training.participants.map((participant) => ({
        ...participant,
        description: cleanInstruction(participant.description),
        workSeconds: Math.max(
          1,
          Math.floor(participant.workSeconds ?? training.workSeconds),
        ),
        restSeconds: Math.max(
          0,
          Math.floor(participant.restSeconds ?? training.restSeconds),
        ),
        entrants: participant.entrants
          .map((entrant) => ({
            ...entrant,
            name: entrant.name.trim(),
            description: cleanInstruction(entrant.description),
            workSeconds:
              training.mode === 'group' &&
              entrant.workSeconds !== undefined
                ? Math.max(1, Math.floor(entrant.workSeconds))
                : undefined,
            restSeconds:
              training.mode === 'group' &&
              entrant.restSeconds !== undefined
                ? Math.max(0, Math.floor(entrant.restSeconds))
                : undefined,
          }))
          .filter((entrant) => entrant.name.length > 0),
      }));

      if (cleanedParticipants.length === 0) {
        notify('Add at least one round');
        return;
      }

      if (cleanedParticipants.some((participant) => participant.entrants.length === 0)) {
        notify('Every person needs a name');
        return;
      }

      const draft = {
        name: name.trim(),
        category,
        rounds: cleanedParticipants.length,
        workSeconds: training.workSeconds,
        restSeconds: training.restSeconds,
        roundsConfig: undefined,
        // Named training stores instructions on each configured round.
        description: undefined,
        participants: cleanedParticipants,
        trainingMode: training.mode,
        soundId,
      };

      await persist(draft);
      return;
    }

    if (training.mode === 'custom') {
      if (training.roundList.length < 1) {
        notify('Add at least one round');
        return;
      }
      if (training.roundList.some((round) => round.workSeconds < 1)) {
        notify('Each round needs at least 1 second of work');
        return;
      }

      const lastRoundIndex = training.roundList.length - 1;
      const cleanedRoundList = training.roundList.map((round, index) => ({
        ...round,
        // The last round never rests — there's no next round to recover for.
        restSeconds: index === lastRoundIndex ? 0 : round.restSeconds,
        description: cleanInstruction(round.description),
      }));

      const draft = {
        name: name.trim(),
        category,
        rounds: cleanedRoundList.length,
        workSeconds: cleanedRoundList[0].workSeconds,
        restSeconds: cleanedRoundList[0].restSeconds,
        roundsConfig: cleanedRoundList,
        // Per-round mode stores instructions on each configured round.
        description: undefined,
        participants: undefined,
        trainingMode: undefined,
        soundId,
      };

      await persist(draft);
      return;
    }

    if (training.rounds < 1 || training.workSeconds < 1 || training.restSeconds < 1) {
      notify('Values must be at least 1 second');
      return;
    }

    const draft = {
      name: name.trim(),
      category,
      rounds: training.rounds,
      workSeconds: training.workSeconds,
      restSeconds: training.restSeconds,
      roundsConfig: undefined,
      description: trimmedDescription,
      participants: undefined,
      trainingMode: undefined,
      soundId,
    };

    await persist(draft);
  };

  const isTraining = training.mode === 'group' || training.mode === 'pair';
  const currentModeLabel = timingModeOptions.find((option) => option.value === training.mode)?.label;
  const fields = (
    <div className="workout-fields">
      <label className="workout-fields__name">
        <span>Workout name</span>
        <input
          {...plainTextInputProps}
          className="text-field"
          type="text"
          enterKeyHint="done"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Heavy Bag Drill"
        />
      </label>
      <button
        type="button"
        aria-label="Type"
        aria-haspopup="dialog"
        aria-expanded={typeSheetOpen}
        className="workout-fields__type"
        onClick={() => setTypeSheetOpen(true)}
      >
        <span>Training type</span>
        <strong>{currentModeLabel}</strong>
        <ChevronDownIcon />
      </button>
    </div>
  );

  return (
    <ConfigurationLayout
      title={current ? 'Edit workout' : 'New workout'}
      backLabel="Close" saveLabel="Save" onBack={() => navigation.goBack()} onSave={save} fields={fields}
    >
      <div className="editor-grid">
        <section className="config-section editor-category">
          <h2>Category</h2>
          <SegmentedControl value={category} onChange={setCategory} options={categoryOptions} />
        </section>
        <div className="editor-program">
          {training.mode === 'uniform' && (
            <>
              <section className="config-section">
                <div className="config-heading-row">
                  <h2>Rounds</h2>
                  <div className="round-stepper">
                    <button type="button" aria-label="Decrease rounds" disabled={training.rounds <= 1} onClick={() => training.setRounds((value) => Math.max(1, value - 1))}>−</button>
                    <span>{training.rounds}</span>
                    <button type="button" aria-label="Increase rounds" onClick={() => training.setRounds((value) => value + 1)}>+</button>
                  </div>
                </div>
                <div className="timing-grid">
                  <TimeWheelField label="WORK" valueSeconds={training.workSeconds} onChange={training.setWorkSeconds} minSeconds={1} />
                  <TimeWheelField label="REST" valueSeconds={training.restSeconds} onChange={training.setRestSeconds} minSeconds={1} />
                </div>
              </section>
              <section className="config-section">
                <h2><label htmlFor="workout-instructions">Description</label></h2>
                <p className="config-hint">Shown under the timer while this workout runs.</p>
                <InstructionField value={description} onChange={setDescription} id="workout-instructions" placeholder="e.g. Jab-cross-hook combos, light footwork" />
              </section>
            </>
          )}
          {training.mode === 'custom' && (
            <section className="config-section">
              <div className="config-heading-row">
                <h2>Rounds ({training.roundList.length})</h2>
                <span className="workout-round-total">Total {formatSecondsToClock(training.totals.total - (training.roundList[training.roundList.length - 1]?.restSeconds ?? 0))}</span>
              </div>
              <div className="round-config-list">
                {training.roundList.map((round, index) => {
                  const isLast = index === training.roundList.length - 1;
                  return (
                    <div key={index} className="round-config">
                      <div className="round-config__header">
                        <h3 className="round-config__title">ROUND {index + 1}</h3>
                        <button type="button" onClick={() => training.removeRound(index)} disabled={training.roundList.length <= 1} aria-label={`Remove round ${index + 1}`} className="round-action">×</button>
                      </div>
                      <div className="timing-grid" data-single={isLast}>
                        <TimeWheelField label="WORK" valueSeconds={round.workSeconds} onChange={(workSeconds) => training.updateRound(index, { workSeconds })} minSeconds={1} />
                        {!isLast && <TimeWheelField label="REST" valueSeconds={round.restSeconds} onChange={(restSeconds) => training.updateRound(index, { restSeconds })} minSeconds={0} />}
                      </div>
                      <div>
                        <div className="config-heading-row">
                          <label htmlFor={`round-${index}-description`} className="field-label">Description</label>
                          <button type="button" onClick={() => handleCopyRoundDescription(index)} disabled={!round.description?.trim()} aria-label={`Copy round ${index + 1} description`} className="round-action">
                            {copiedRoundIndex === index ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                          </button>
                        </div>
                        <InstructionField id={`round-${index}-description`} aria-label={`Description for round ${index + 1}`} value={round.description ?? ''} onChange={(description) => training.updateRound(index, { description })} placeholder="e.g. Jab-cross-hook combos, light footwork" />
                      </div>
                    </div>
                  );
                })}
              </div>
              <PrimaryButton label="+ Add round" variant="secondary" onPress={training.addRound} />
            </section>
          )}
          {isTraining && <SessionDetailsPanel training={training} rosterOptionsFor={rosterOptionsFor} onManageRoster={() => navigation.navigate('Settings')} />}
        </div>
        <section className="config-section editor-bell">
          <h2>Alert sound</h2>
          <SegmentedControl
            value={soundId}
            onChange={(next) => { setSoundId(next); void play(next, { vibrate: false }); }}
            options={soundOptions.map((option) => ({ label: soundLabel(option.label), value: option.id }))}
          />
        </section>
      </div>
      <TrainingTypeSheet open={typeSheetOpen} value={training.mode} options={timingModeOptions}
        onSelect={(next) => { handleModeChange(next); setTypeSheetOpen(false); }} onClose={() => setTypeSheetOpen(false)} />
    </ConfigurationLayout>
  );
};
