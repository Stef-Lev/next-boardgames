import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import styles from "./ColorPicker.module.css";

type Props = {
  label: string;
  value: 1 | 2;
  onChange: (color: 1 | 2) => void;
  options: readonly { value: 1 | 2; name: string; hint: string; icon: ReactNode }[];
  className?: string;
};

export default function ColorPicker({ label, value, onChange, options, className = "" }: Props) {
  const t = useTranslations("shared.colorPicker");
  return (
    <div className={`${styles.picker} ${className}`} role="group" aria-label={label}>
      <p className={styles.label}>{label}</p>
      <div className={styles.options}>
        {options.map((option) => (
          <button key={option.value} className={styles.option} type="button" aria-label={t("option", { name: option.name, hint: option.hint })}
            aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            <span className={styles.disc} aria-hidden="true">{option.icon}</span>
            <span className={styles.optionText}><strong>{option.name}</strong><small>{option.hint}</small></span>
          </button>
        ))}
      </div>
    </div>
  );
}
