"use client";

import { useId, type ComponentPropsWithoutRef } from "react";
import { Input } from "react-aria-components";
import styles from "./FormControls.module.css";

type Props = ComponentPropsWithoutRef<"input"> & {
  label: string;
  hint?: string;
  error?: string;
};

export default function TextField({ label, hint, error, id, className = "", ...props }: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [props["aria-describedby"], hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>{label}</label>
      <Input {...props} id={inputId} className={`${styles.control} ${error ? styles.invalid : ""} ${className}`}
        aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={describedBy} />
      {hint && <span id={hintId} className={styles.message}>{hint}</span>}
      {error && <span id={errorId} className={styles.error}>{error}</span>}
    </div>
  );
}
