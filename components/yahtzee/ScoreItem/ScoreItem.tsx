import styles from "./ScoreItem.module.css";

type Props = {
  title: string;
  value: number | null;
  preview?: number;
  onSelect?: () => void;
  variant?: "summary" | "sum" | "total";
  className?: string;
};

export default function ScoreItem({ title, value, preview, onSelect, variant, className = "" }: Props) {
  const content = (
    <>
      <span>{title}</span>
      <span className={`${styles.value} ${preview !== undefined ? styles.preview : ""}`}>
        {value ?? preview ?? "–"}
      </span>
    </>
  );

  if (onSelect) {
    return (
      <button type="button" className={`${styles.row} ${styles.selectable} ${className}`} onClick={onSelect}>
        {content}
      </button>
    );
  }
  return (
    <div className={`${styles.row} ${variant ? styles.special : ""} ${variant === "sum" ? styles.sum : ""} ${variant === "total" ? styles.total : ""} ${value !== null && !variant ? styles.scored : ""} ${className}`}>
      {content}
    </div>
  );
}
