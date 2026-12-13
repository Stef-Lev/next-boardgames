"use client";

import { useState } from "react";
import Dialog from "../../shared/Dialog/Dialog";
import styles from "./RematchDialog.module.css";

type Props = {
  finished: boolean;
  ownSuggested: boolean;
  otherSuggested: boolean;
  otherPlayerName: string;
  disabled: boolean;
  onSuggest: () => void;
  className?: string;
};

export default function RematchDialog({
  finished,
  ownSuggested,
  otherSuggested,
  otherPlayerName,
  disabled,
  onSuggest,
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [dismissedSuggestion, setDismissedSuggestion] = useState(false);
  const actionLabel = otherSuggested ? "Accept rematch" : "Suggest rematch";
  const incomingSuggestion = otherSuggested && !ownSuggested;
  const close = () => {
    setOpen(false);
    if (incomingSuggestion) setDismissedSuggestion(true);
  };

  return (
    <div className={`${styles.rematch} ${className}`}>
      <p className={styles.message} aria-live="polite">
        {ownSuggested
          ? `Rematch suggested. Waiting for ${otherPlayerName}…`
          : otherSuggested
            ? `${otherPlayerName} suggested a rematch.`
            : "Want to play again?"}
      </p>
      <button
        className={styles.trigger}
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled || ownSuggested}
      >
        {ownSuggested ? "Suggestion sent" : actionLabel}
      </button>
      <Dialog
        open={finished && (open || (incomingSuggestion && !dismissedSuggestion))}
        title={otherSuggested ? "Accept the rematch?" : "Suggest a rematch?"}
        description={otherSuggested
          ? `${otherPlayerName} is ready for another game. Accept to start a new one.`
          : `Send ${otherPlayerName} a rematch suggestion. A new game starts when they accept.`}
        onClose={close}
        actions={
          <>
            <button type="button" onClick={close}>Not now</button>
            <button type="button" data-variant="primary" onClick={() => {
              onSuggest();
              close();
            }}>{actionLabel}</button>
          </>
        }
      />
    </div>
  );
}
