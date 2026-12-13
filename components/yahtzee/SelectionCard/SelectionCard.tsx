import styles from "./SelectionCard.module.css";

type Props = {
  number: string;
  title: string;
  description: string;
  onClick: () => void;
  className?: string;
};

export default function SelectionCard({ number, title, description, onClick, className = "" }: Props) {
  return (
    <button type="button" className={`${styles.card} ${className}`} onClick={onClick}>
      <span className={styles.number}>{number}</span>
      <strong className={styles.title}>{title}</strong>
      <span className={styles.description}>{description}</span>
    </button>
  );
}
