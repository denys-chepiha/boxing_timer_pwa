// Core
import { useEffect, useMemo, useState } from 'react';
// Components
import { ConfigurationLayout } from '@/components/ConfigurationLayout/ConfigurationLayout';
import { IconButton } from '@/components/IconButton';
import { PlusIcon, TrashIcon } from '@/components/Icons';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TimeWheelField } from '@/components/TimeWheelField';
// Hooks
import { useSessions } from '@/app/SessionsProvider';
import { soundOptions, useSound } from '@/hooks/useSound';
import { useTheme } from '@/theme/ThemeProvider';
// Repositories
import { rosterStorage } from '@/storage/rosterStorage';
import { defaultSettings, settingsStorage } from '@/storage/settingsStorage';
// Types
import type { ScreenProps } from '@/navigation/RootNavigator';
import type { ThemeMode } from '@/types/models';
// Styles
import './SettingsScreen.css';
// Utils
import { notify } from '@/utils/dialog';
// Consts
import { plainTextInputProps } from '@/consts/forms';

const themeOptions: { label: string; value: ThemeMode }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

const soundLabel = (label: string) =>
  label
    .replace('Boxing Gong (Default)', 'Boxing')
    .replace('Classic Gong', 'Classic')
    .replace('Gong (Legacy)', 'Gong');

export const SettingsScreen = ({ navigation }: ScreenProps<'Settings'>) => {
  const { mode, setMode } = useTheme();
  const { applySoundToAll } = useSessions();
  const { play } = useSound();
  const [defaultSoundId, setDefaultSoundId] = useState(defaultSettings.defaultSoundId);
  const [keepScreenAwake, setKeepScreenAwake] = useState(defaultSettings.keepScreenAwake);
  const [prepSeconds, setPrepSeconds] = useState(defaultSettings.prepSeconds);
  const [roster, setRoster] = useState<string[]>([]);
  const [newBoxerName, setNewBoxerName] = useState('');

  useEffect(() => {
    let mounted = true;
    void settingsStorage.get().then((settings) => {
      if (mounted) {
        setDefaultSoundId(settings.defaultSoundId);
        setKeepScreenAwake(settings.keepScreenAwake);
        setPrepSeconds(settings.prepSeconds);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    void rosterStorage.getAll().then((names) => {
      if (mounted) {
        setRoster(names);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const addBoxer = async () => {
    const trimmed = newBoxerName.trim();
    if (!trimmed) {
      return;
    }
    setRoster(await rosterStorage.add(trimmed));
    setNewBoxerName('');
  };

  const removeBoxer = async (nameToRemove: string) => {
    setRoster(await rosterStorage.remove(nameToRemove));
  };

  const save = async () => {
    if (prepSeconds < 0) {
      notify('Prep countdown must be 0 or more');
      return;
    }

    await settingsStorage.save({
      themeMode: mode,
      defaultSoundId,
      keepScreenAwake,
      prepSeconds,
    });
    await applySoundToAll(defaultSoundId);
    navigation.navigate('SessionsList');
  };

  const soundSegmentOptions = useMemo(
    () => soundOptions.map((option) => ({ label: soundLabel(option.label), value: option.id })),
    [],
  );

  return (
    <ConfigurationLayout title="Settings" backLabel="Back" saveLabel="Save settings" onBack={() => navigation.goBack()} onSave={save}>
      <div className="settings-grid">
        <section className="config-section">
          <div>
            <h2>Appearance</h2>
            <p className="config-hint">
              System follows your device’s theme.
            </p>
          </div>
          <SegmentedControl
            value={mode}
            onChange={(next) => void setMode(next)}
            options={themeOptions}
            maxPerRow={3}
          />
        </section>

        <section className="config-section">
          <div>
            <h2>Default bell</h2>
            <p className="config-hint">
              Tap a sound to preview it. Saving applies it to all programs.
            </p>
          </div>
          <SegmentedControl
            value={defaultSoundId}
            onChange={(next) => {
              setDefaultSoundId(next);
              void play(next, { vibrate: false });
            }}
            options={soundSegmentOptions}
            maxPerRow={3}
          />
        </section>

        <section className="config-section settings-roster">
          <div>
            <h2>Boxers</h2>
            <p className="config-hint">
              Save names here to assign boxers to group and pair rounds.
            </p>
          </div>

          <div className="roster-add">
            <input
              {...plainTextInputProps}
              className="text-field"
              type="text"
              enterKeyHint="done"
              aria-label="New boxer name"
              value={newBoxerName}
              onChange={(event) => setNewBoxerName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void addBoxer();
                }
              }}
              placeholder="Add a boxer"
            />
            <PrimaryButton
              label="Add"
              icon={<PlusIcon />}
              onPress={() => void addBoxer()}
            />
          </div>

          {roster.length > 0 ? (
            <div className="roster-list">
              {roster.map((boxerName) => (
                <div key={boxerName} className="roster-row">
                  <span className="roster-row__name">{boxerName}</span>
                  <IconButton
                    ariaLabel={`Remove ${boxerName}`}
                    icon={<TrashIcon />}
                    onPress={() => void removeBoxer(boxerName)}
                    variant="ghost"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="roster-empty">No boxers saved yet.</div>
          )}
        </section>

        <section className="config-section">
          <div>
            <h2>Get ready countdown</h2>
            <p className="config-hint">
              Time before the first round starts.
            </p>
          </div>
          <div className="settings-prep-field">
            <TimeWheelField
              label="GET READY"
              valueSeconds={prepSeconds}
              onChange={setPrepSeconds}
              minSeconds={0}
              maxMinutes={10}
            />
          </div>
        </section>

        <section className="config-section">
          <label className="toggle-row">
            <div className="toggle-row__copy">
              <h2>Keep screen awake</h2>
              <p className="config-hint">
                Keep the display on during a workout.
              </p>
            </div>
            <span className="toggle">
              <input
                type="checkbox"
                checked={keepScreenAwake}
                onChange={(event) => setKeepScreenAwake(event.target.checked)}
              />
              <span className="toggle__track" aria-hidden="true" />
              <span className="toggle__thumb" aria-hidden="true" />
            </span>
          </label>
        </section>

      </div>
    </ConfigurationLayout>
  );
};
