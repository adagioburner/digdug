import { type ReactNode, useEffect, useRef } from 'react';

interface DialogProps {
  readonly title: string;
  readonly className?: string;
  /** Called however it is closed: by its button, by Escape, or by a tap beside it. */
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/** A box over the page: the browser's own, which keeps the focus inside and closes on Escape. */
export function Dialog({ title, className = '', onClose, children }: DialogProps) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={box}
      className={className}
      aria-label={title}
      // Escape and a tap beside the box go through here, so that the page always knows it is closed.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="inside">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

interface AskProps {
  readonly question: string;
  readonly children: ReactNode;
  readonly no: string;
  readonly yes: string;
  readonly onNo: () => void;
  readonly onYes: () => void;
}

/** A question before something that cannot be taken back. */
export function Ask({ question, children, no, yes, onNo, onYes }: AskProps) {
  return (
    <Dialog title={question} className="ask" onClose={onNo}>
      {children}
      <div className="answers">
        <button type="button" onClick={onNo}>
          {no}
        </button>
        <button type="button" className="main" onClick={onYes}>
          {yes}
        </button>
      </div>
    </Dialog>
  );
}
