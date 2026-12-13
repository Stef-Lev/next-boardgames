import { useId, type ComponentPropsWithoutRef } from "react";
import styles from "./FormControls.module.css";

type Props = ComponentPropsWithoutRef<"select"> & {
  label: string;
  hint?: string;
  error?: string;
};

export default function Select({ label, hint, error, id, className = "", children, ...props }: Props) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hintId = `${selectId}-hint`;
  const errorId = `${selectId}-error`;
  const describedBy = [props["aria-describedby"], hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={selectId}>{label}</label>
      <select {...props} id={selectId} className={`${styles.control} ${error ? styles.invalid : ""} ${className}`}
        aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={describedBy}>
        {children}
      </select>
      {hint && <span id={hintId} className={styles.message}>{hint}</span>}
      {error && <span id={errorId} className={styles.error}>{error}</span>}
    </div>
  );
}
