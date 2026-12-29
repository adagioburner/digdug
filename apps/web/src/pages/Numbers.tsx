import { DEFAULT_CONFIG, GDD_ROWS, type GddRow, isNotDecided } from '@digdug/config';

import { inWords } from '../format.ts';

const commit = import.meta.env.VITE_BUILD_COMMIT;
const repository = import.meta.env.VITE_BUILD_REPOSITORY_URL;

const PARTS = [
  { part: 'game', title: 'The game' },
  { part: 'play', title: 'Who plays, and how' },
] as const;

const ADDED = [
  { part: 'boardgen', title: 'Added by the code: making boards' },
  { part: 'board_checks', title: 'Added by the code: measuring boards' },
  { part: 'board_page', title: 'Added by the code: what this page offers' },
  { part: 'game_page', title: 'Added by the code: the pages of a game' },
  { part: 'standin', title: 'Added by the code: the stand-in players' },
  { part: 'game_report', title: 'Added by the code: measuring games' },
] as const;

/** Every number the game has so far: the design document's, and those the code adds for itself. */
export function Numbers() {
  return (
    <details className="numbers">
      <summary>Every number of the game so far</summary>
      {PARTS.map(({ part, title }) => (
        <section key={part}>
          <h2>{title}</h2>
          <dl>
            {GDD_ROWS.filter((row) => row.part === part).map((row) => (
              <Row key={row.parameter} row={row} />
            ))}
          </dl>
        </section>
      ))}
      {ADDED.map(({ part, title }) => (
        <section key={part}>
          <h2>{title}</h2>
          <p className="note">None of these is a decision about the game.</p>
          <dl>
            {Object.entries(DEFAULT_CONFIG.engineering[part]).map(([name, value]) => (
              <div key={name} className="row">
                <dt>{name}</dt>
                <dd>{inWords(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </details>
  );
}

/** A row of GDD §9: its wording, then the values the code holds for it. */
function Row({ row }: { readonly row: GddRow }) {
  const part: object = DEFAULT_CONFIG[row.part];
  return (
    <div className="row">
      <dt>{row.parameter.replaceAll('`', '')}</dt>
      <dd>
        {row.value.replaceAll('`', '')} <span className="source">{row.source}</span>
        {row.keys.map((key) => {
          const value: unknown = part[key as keyof typeof part];
          return (
            <span key={key} className={isNotDecided(value) ? 'held waiting' : 'held'}>
              <code>{key}</code> {inWords(value)}
            </span>
          );
        })}
      </dd>
    </div>
  );
}

/** Which commit the page was built from, so that it is clear what is being looked at. */
export function Build() {
  if (!commit) return <>Built on someone’s own computer, from no particular commit.</>;
  const name = <code>{commit.slice(0, 7)}</code>;
  return <>Built from commit {repository ? <a href={`${repository}/commit/${commit}`}>{name}</a> : name}.</>;
}
