import { type BoardReport, generateBatch, measureBoard, reportOnBatch, totals } from '@digdug/boardgen';
import { type Config, DEFAULT_CONFIG, ROCK_TYPES, type RockType } from '@digdug/config';
import type { Board } from '@digdug/core';
import { useState } from 'react';

import { Swatch } from '../board/Swatch.tsx';

const percent = (share: number): string => `${Math.round(100 * share)}%`;
const QUARTERS = [0, 1, 2, 3];

interface OnePage {
  readonly players: number;
  readonly config: Config;
}

/** One board counted. */
export function BoardNumbers({ board, players, config }: OnePage & { readonly board: Board }) {
  const measure = measureBoard(board);
  const { hexes, nuggets, rockHexes, nearestAverage, rockInTypicalClusters } = totals([measure], config.game);
  const sizes = measure.clusters.map((cluster) => cluster.hexes.length);
  const { cluster_columns: typical } = config.game;

  /** Each quarter of the rows, with its rock counted up. */
  const quarters = QUARTERS.map((quarter) => {
    const rows = measure.rocksByRow.filter((_, row) => Math.floor((4 * row) / board.height) === quarter);
    const count = (name: RockType): number => rows.reduce((sum, row) => sum + row[name], 0);
    return { count, all: ROCK_TYPES.reduce((sum, name) => sum + count(name), 0) };
  });

  return (
    <section>
      <h2>This board in numbers</h2>
      <ul className="facts">
        <li>
          {hexes} hexes: {rockHexes} of rock and <strong>{nuggets} nuggets</strong>, {(nuggets / players).toFixed(1)} for
          each of {players} players.
        </li>
        {nearestAverage !== undefined && (
          <li>
            From a nugget to the nearest other: <strong>{nearestAverage.toFixed(1)} steps</strong> on average, and never
            fewer than {Math.min(...measure.nearestNuggets)}.
          </li>
        )}
        <li>
          {sizes.length} clusters of rock, the largest of <strong>{Math.max(...sizes)} hexes</strong>.{' '}
          {percent(rockInTypicalClusters / rockHexes)} of the rock is in clusters that stand in {typical.min} to {typical.max}{' '}
          columns.
        </li>
      </ul>
      <table>
        <caption>Each rock’s share of the rock, from the top quarter of the board to the bottom one</caption>
        <thead>
          <tr>
            <th scope="col">Rock</th>
            {['Top', '2nd', '3rd', 'Bottom'].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROCK_TYPES.map((name) => (
            <tr key={name}>
              <th scope="row">
                <Swatch cell={name} />
                {name}
              </th>
              {quarters.map(({ count, all }, quarter) => (
                <td key={quarter} className={count(name) === 0 ? 'none' : undefined}>
                  {all === 0 ? '' : percent(count(name) / all)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Many boards with the page's settings, measured against the aims of GDD §2. */
export function ManyBoards({ players, config }: OnePage) {
  const { report_boards } = DEFAULT_CONFIG.engineering.board_checks;
  const [report, setReport] = useState<BoardReport | 'measuring'>();

  const measure = (): void => {
    setReport('measuring');
    // Let the button say so before the page is busy.
    setTimeout(() => setReport(reportOnBatch(generateBatch(players, config, report_boards), config)), 30);
  };

  return (
    <section>
      <h2>Many boards like this</h2>
      <p className="note">
        One board can be a lucky one. This makes {report_boards} with the settings above and measures them against the
        aims.
      </p>
      {typeof report !== 'object' && (
        <button type="button" onClick={measure} disabled={report === 'measuring'}>
          {report === 'measuring' ? 'Measuring…' : `Measure ${report_boards} boards`}
        </button>
      )}
      {typeof report === 'object' && (
        <>
          <ul className="checks">
            {report.checks.map(({ name, aim, measured, holds }) => (
              <li key={name} className={holds ? 'holds' : 'misses'}>
                <strong>{name}:</strong> {measured}
                <span className="aim">
                  {holds ? 'Holds' : 'Missed'}. The aim: {aim}.
                </span>
              </li>
            ))}
          </ul>
          <ul className="facts">
            {report.notes.map((note) => (
              <li key={note}>{note}.</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
