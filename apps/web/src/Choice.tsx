import { useId } from 'react';

interface Props<Value extends string | number> {
  readonly legend: string;
  readonly note?: string;
  readonly offered: readonly Value[];
  /** What each value is called; the value itself if not given. */
  readonly words?: readonly string[];
  readonly chosen: Value;
  readonly onChoose: (value: Value) => void;
}

/** One value out of a few, side by side, big enough for a thumb. */
export function Choice<Value extends string | number>({ legend, note, offered, words, chosen, onChoose }: Props<Value>) {
  const id = useId();
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className="offered">
        {offered.map((value, i) => (
          <label key={value}>
            <input type="radio" name={id} checked={value === chosen} onChange={() => onChoose(value)} />
            <span>{words?.[i] ?? value}</span>
          </label>
        ))}
      </div>
      {note && <p className="note">{note}</p>}
    </fieldset>
  );
}
