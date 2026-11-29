// Core
import { useMemo, useState } from 'react';
// Components
import { BoxTimerMark } from '@/components/BoxTimerMark/BoxTimerMark';
import { useSessions } from '@/app/SessionsProvider';
import { PlusIcon, SearchIcon, SettingsIcon, TimerIcon } from '@/components/Icons';
import { ScreenBody } from '@/components/ScreenBody/ScreenBody';
import { SessionCard } from '@/components/SessionCard/SessionCard';
// Types
import type { ScreenProps } from '@/navigation/RootNavigator';
import type { SessionCategory } from '@/types/models';
// Styles
import './SessionsListScreen.css';
// Utils
import { confirmAction } from '@/utils/dialog';
import { formatSecondsToClock } from '@/utils/timeFormat';
// Consts
import { defaultIntervals } from '@/consts/defaultIntervals';
import { plainTextInputProps } from '@/consts/forms';

type FilterValue = 'all' | SessionCategory;
const filters: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'all' },
  { label: 'Boxing', value: 'boxing' },
  { label: 'Running', value: 'running' },
  { label: 'Custom', value: 'custom' },
];
const imageBase = import.meta.env.BASE_URL + 'images/ringside/ringside';

export const SessionsListScreen = ({ navigation }: ScreenProps<'SessionsList'>) => {
  const { sessions, isLoading, deleteSession } = useSessions();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterValue>('all');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sessions.filter((session) =>
      (activeFilter === 'all' || session.category === activeFilter) &&
      session.name.toLowerCase().includes(query),
    );
  }, [activeFilter, search, sessions]);

  const createProgram = () => navigation.navigate('SessionEditor',
    activeFilter === 'all' ? undefined : { category: activeFilter });
  const hasFilters = Boolean(search.trim()) || activeFilter !== 'all';

  return (
    <main className="app-shell library">
      <header className="library-header">
        <div className="library-header__inside">
          <div className="box-wordmark" aria-label="Box Timer">
            <BoxTimerMark />
            <span>Box Timer</span>
          </div>
          <nav className="library-nav" aria-label="Main navigation">
            <a className="library-nav__here" href="#program-library">Programs</a>
            <button type="button" onClick={() => navigation.navigate('Settings')}><SettingsIcon size={17} />Settings</button>
          </nav>
        </div>
      </header>

      <ScreenBody label="Workout library" contentClassName="library-body">
        <section className="builder-cover" aria-labelledby="builder-title">
          <img className="builder-cover__photo" src={imageBase + '.webp'}
            srcSet={imageBase + '-700.webp 700w, ' + imageBase + '.webp 1250w'}
            sizes="(min-width: 1200px) 900px, (min-width: 700px) 78vw, 100vw" width="1250" height="833"
            alt="" fetchPriority="high" />
          <div className="builder-cover__body">
            <h1 id="builder-title">Workout<br />builder<span>.</span></h1>
            <dl className="builder-cover__intervals" aria-label="Default workout intervals">
              <div><dt>Rounds</dt><dd>{String(defaultIntervals.rounds).padStart(2, '0')}</dd></div>
              <div><dt>Work</dt><dd>{formatSecondsToClock(defaultIntervals.workSeconds)}</dd></div>
              <div><dt>Rest</dt><dd>{formatSecondsToClock(defaultIntervals.restSeconds)}</dd></div>
            </dl>
            <button type="button" className="builder-cover__create" onClick={createProgram}><PlusIcon size={18} />Create program</button>
          </div>
        </section>

        <section id="program-library" aria-labelledby="library-title">
          <div className="library-heading">
            <div className="library-heading__title">
              <h2 id="library-title">Programs</h2>
              {!isLoading && <span className="library-count" aria-label={sessions.length + ' saved programs'}>{String(sessions.length).padStart(2, '0')}</span>}
            </div>
            <div className="library-search">
              <SearchIcon size={17} />
              <input {...plainTextInputProps} type="search" enterKeyHint="search" value={search}
                onChange={(event) => setSearch(event.target.value)} placeholder="Search saved workouts..." aria-label="Search saved workouts" />
            </div>
          </div>

          <div className="library-filters" role="group" aria-label="Program category">
            {filters.map(({ label, value }) => (
              <button key={value} type="button" aria-pressed={activeFilter === value} onClick={() => setActiveFilter(value)}>{label}</button>
            ))}
          </div>

          <div className="library-results" aria-live="polite">
            {filtered.map((item) => (
              <SessionCard key={item.id} session={item}
                onPress={() => navigation.navigate('SessionRun', { sessionId: item.id })}
                onEdit={() => navigation.navigate('SessionEditor', { sessionId: item.id })}
                onDelete={() => {
                  if (confirmAction(`Delete "${item.name}"?`)) void deleteSession(item.id);
                }}
              />
            ))}
            {!filtered.length && (
              <div className="library-empty">
                <span className="library-empty__icon" aria-hidden="true"><TimerIcon size={32} /></span>
                <div>
                  <h3>{isLoading ? 'Loading programs' : 'No programs found'}</h3>
                  <p>{hasFilters ? 'Try a different name or category.' : 'Your saved workouts will appear here.'}</p>
                </div>
                {!isLoading && (hasFilters
                  ? <button type="button" onClick={() => { setSearch(''); setActiveFilter('all'); }}>Clear filters</button>
                  : <button type="button" onClick={createProgram}>New workout <PlusIcon size={16} /></button>)}
              </div>
            )}
          </div>
        </section>
      </ScreenBody>
    </main>
  );
};
