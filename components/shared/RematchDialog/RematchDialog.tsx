"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Dialog from "../Dialog/Dialog";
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

export default function RematchDialog(props: Props) {
  return <RematchControls key={`${props.finished}-${props.otherSuggested}`} {...props} />;
}

function RematchControls({
  finished,
  ownSuggested,
  otherSuggested,
  otherPlayerName,
  disabled,
  onSuggest,
  className = "",
}: Props) {
  const t = useTranslations("shared.rematch");
  const [open, setOpen] = useState(false);
  const [dismissedSuggestion, setDismissedSuggestion] = useState(false);
  const actionLabel = t(otherSuggested ? "accept" : "suggest");
  const incomingSuggestion = otherSuggested && !ownSuggested;
  const close = () => {
    setOpen(false);
    if (incomingSuggestion) setDismissedSuggestion(true);
  };

  return (
    <div className={`${styles.rematch} ${className}`}>
      <p className={styles.message} aria-live="polite">
        {ownSuggested
          ? t("waiting", { player: otherPlayerName })
          : otherSuggested
            ? t("incoming", { player: otherPlayerName })
            : t("prompt")}
      </p>
      <button
        className={styles.trigger}
        type="button"
        onClick={() => setOpen(true)}
        disabled={!finished || disabled || ownSuggested}
      >
        {ownSuggested ? t("sent") : actionLabel}
      </button>
      <Dialog
        open={finished && !ownSuggested && (open || (incomingSuggestion && !dismissedSuggestion))}
        title={t(otherSuggested ? "acceptTitle" : "suggestTitle")}
        description={otherSuggested
          ? t("acceptDescription", { player: otherPlayerName })
          : t("suggestDescription", { player: otherPlayerName })}
        onClose={close}
        actions={
          <>
            <button type="button" onClick={close}>{t("cancel")}</button>
            <button className={styles.confirm} type="button" data-variant="primary" disabled={disabled || ownSuggested} onClick={() => {
              onSuggest();
              close();
            }}>{actionLabel}</button>
          </>
        }
      />
    </div>
  );
}
