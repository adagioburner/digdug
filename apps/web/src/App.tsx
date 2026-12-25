import { DEFAULT_CONFIG, GDD_ROWS, type GddRow, isNotDecided } from '@digdug/config';

import { inWords } from './format.ts';

const commit = import.meta.env.VITE_BUILD_COMMIT;
const repository = import.meta.env.VITE_BUILD_REPOSITORY_URL;

const PARTS = [
  { part: 'game', title: 'The game' },
  { part: 'play', title: 'Who plays, and how' },
] as const;

/** The first page of the site, there to prove that it works. Phase 1 replaces it. */
export function App() {
  return (
    <main>
      <header>
        <h1>Dig It Up</h1>
        <p>There is nothing to play yet. This page shows that the site works, and the numbers the game has so far.</p>
        <p className="build">
          <Build />
        </p>
      </header>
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
    </main>
  );
}

function Build() {
  if (!commit) return <>Built on someone’s own computer, from no particular commit.</>;
  const name = <code>{commit.slice(0, 7)}</code>;
  return <>Built from commit {repository ? <a href={`${repository}/commit/${commit}`}>{name}</a> : name}.</>;
}

/** A row of GDD §9: its wording, then the values the code holds for it. */
function Row({ row }: { row: GddRow }) {
  const part: object = DEFAULT_CONFIG[row.part];
  return (
    <div className="row">
      <dt>{row.parameter.replaceAll('`', '')}</dt>
      <dd>
        {row.value} <span className="source">{row.source}</span>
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
