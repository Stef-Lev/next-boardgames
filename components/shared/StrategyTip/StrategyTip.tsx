import styles from "./StrategyTip.module.css";

type Props = {
  number: string;
  title: string;
  description: string;
  className?: string;
};

export default function StrategyTip({ number, title, description, className = "" }: Props) {
  return (
    <article className={`${styles.tip} ${className}`}>
      <span className={styles.number} aria-hidden="true">{number}</span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  );
}
