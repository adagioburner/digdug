interface Props {
  /** What is going on: "Ann is thinking…". */
  readonly words: string;
  readonly seconds: number;
}

/** A computer at its thoughts, over a bar that fills as its time goes by (GDD §11.7). */
export function ThinkingBar({ words, seconds }: Props) {
  return (
    <div className="turn-bar">
      <p className="thinking">
        {words}
        <span className="time" style={{ animationDuration: `${seconds}s` }} />
      </p>
    </div>
  );
}
