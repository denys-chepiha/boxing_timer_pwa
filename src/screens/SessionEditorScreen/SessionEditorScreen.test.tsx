// Core
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
// Components
import { SessionEditorScreen } from './SessionEditorScreen';
// Hooks
import { useSessions } from '@/app/SessionsProvider';
// Repositories
import { sessionsStorage } from '@/storage/sessionsStorage';
// Types
import type { Session } from '@/types/models';
// Utils
import { makeSession, renderWithProviders } from '@/test/utils';

const openEditor = async (existing?: Session) => {
  if (existing) await sessionsStorage.saveAll([existing]);
  const navigation = { navigate: vi.fn(), goBack: vi.fn() };
  const ReadyEditor = () => {
    const { isLoading } = useSessions();
    if (isLoading) return null;
    return <SessionEditorScreen navigation={navigation} route={{ name: 'SessionEditor', params: { sessionId: existing?.id } }} />;
  };
  renderWithProviders(<ReadyEditor />);
  await screen.findByRole('button', { name: 'Save' });
  return userEvent.setup();
};

const longNote = 'Keep your hands up between combinations. '.repeat(4);

describe('workout instruction limits', () => {
  it('caps pasted text and updates the counter in shared, per-round, group and partner fields', async () => {
    const user = await openEditor();
    const paste = async (field: HTMLElement) => {
      await user.click(field);
      await user.paste(longNote);
      expect(field).toHaveValue(longNote.slice(0, 120));
      expect(field).toHaveAccessibleDescription('120 / 120');
    };
    const chooseType = async (name: string) => {
      await user.click(screen.getByRole('button', { name: 'Type' }));
      await user.click(screen.getByRole('button', { name }));
    };
    await paste(screen.getByRole('textbox', { name: 'Description' }));
    await chooseType('Per round');
    await paste(screen.getByLabelText('Description for round 1'));
    await chooseType('Group Training');
    await paste(screen.getByLabelText('Workout instructions for round 1'));
    await user.click(screen.getByRole('button', { name: 'Configure partner 1 in round 1' }));
    await paste(screen.getByRole('textbox', { name: 'Workout instructions' }));
  });

  it('preserves existing long notes and limits copies when adding a group round', async () => {
    const partnerNote = `${longNote}Practice pivots.`;
    const group = makeSession({ trainingMode: 'group', participants: [
      { id: 'p1', description: longNote, entrants: [{ name: 'Ava', description: partnerNote }] },
    ] });
    const user = await openEditor(group);
    await user.click(screen.getByRole('button', { name: '+ Add round' }));
    expect(screen.getByLabelText('Workout instructions for round 1')).toHaveValue(longNote);
    expect(screen.getByLabelText('Workout instructions for round 2')).toHaveValue(longNote.slice(0, 120));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    const [saved] = await sessionsStorage.getAll();
    expect(saved.participants?.[0]).toMatchObject({ description: longNote, entrants: [{ description: partnerNote }] });
    expect(saved.participants?.[1]).toMatchObject({ description: longNote.slice(0, 120).trim(), entrants: [{ description: partnerNote.slice(0, 120).trim() }] });
  });

  it('keeps untouched legacy round notes when renaming and requires edited notes to fit', async () => {
    const legacy = makeSession({ roundsConfig: [{ workSeconds: 90, restSeconds: 0, description: longNote }] });
    const user = await openEditor(legacy);
    await user.type(screen.getByRole('textbox', { name: 'Workout name' }), ' II');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect((await sessionsStorage.getAll())[0].roundsConfig?.[0].description).toBe(longNote);
    const note = screen.getByLabelText('Description for round 1');
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    fireEvent.change(note, { target: { value: longNote.slice(0, -1) } });
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(alert).toHaveBeenCalledWith('Shorten edited instructions to 120 characters before saving.');
    expect((await sessionsStorage.getAll())[0].roundsConfig?.[0].description).toBe(longNote);
    await user.clear(note);
    await user.paste('Keep moving.');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect((await sessionsStorage.getAll())[0].roundsConfig?.[0].description).toBe('Keep moving.');
    alert.mockRestore();
  });

  it('returns keyboard focus to the partner sheet when the interval picker closes', async () => {
    const user = await openEditor(makeSession({ trainingMode: 'group', participants: [
      { id: 'p1', description: 'Footwork', entrants: [{ name: 'Ava' }] },
    ] }));
    const partnerButton = screen.getByRole('button', { name: 'Configure Ava in round 1' });
    await user.click(partnerButton);
    const sheet = screen.getByRole('dialog', { name: 'Partner configuration' });
    const timeButton = within(sheet).getByRole('button', { name: /WORK TIME/ });
    await user.click(timeButton);
    await user.keyboard('{Escape}');
    expect(timeButton).toHaveFocus();
    expect(screen.queryByRole('dialog', { name: 'WORK TIME interval' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(sheet).not.toBeInTheDocument());
    expect(partnerButton).toHaveFocus();
  });
});
