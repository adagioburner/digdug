import { type InputHTMLAttributes, useEffect, useRef, useState } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  readonly value: string;
  readonly onText: (text: string) => void;
  /** Milliseconds without a keystroke before what was typed is passed on, or null to pass on every one. */
  readonly settleMs: number | null;
  /** Whether a text cannot be used. While typing settles it is not passed on, and leaving the box takes it back. */
  readonly isWrong?: (text: string) => boolean;
}

/**
 * A box to type in. A game on the server is not sent every keystroke, so there
 * the box keeps what is being typed until the typing rests or the box is left.
 */
export function TextBox({ value, onText, settleMs, isWrong = () => false, ...input }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ onText, value });
  useEffect(() => {
    latest.current = { onText, value };
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const pass = (text: string): void => {
    clearTimeout(timer.current);
    if (!isWrong(text) && text.trim() !== '' && text.trim() !== latest.current.value) latest.current.onText(text.trim());
  };
  const type = (text: string): void => {
    if (settleMs === null) {
      onText(text);
      return;
    }
    setDraft(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => pass(text), settleMs);
  };
  const shown = draft ?? value;
  return (
    <input
      {...input}
      value={shown}
      {...('aria-invalid' in input && { 'aria-invalid': isWrong(shown) })}
      onChange={({ target }) => type(target.value)}
      onBlur={() => {
        if (draft !== null) pass(draft);
        setDraft(null);
      }}
      onKeyDown={(event) => {
        // Enter is how a phone's keyboard is put away.
        if (event.key === 'Enter' && settleMs !== null) event.currentTarget.blur();
      }}
    />
  );
}
