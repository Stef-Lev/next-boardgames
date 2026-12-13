import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { useTranslations } from "next-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./Stepper.module.css";

type Step = {
  id: string;
  label: string;
};

type Props = {
  steps: readonly Step[];
  currentStep: string;
  ariaLabel: string;
  className?: string;
};

export default function Stepper({ steps, currentStep, ariaLabel, className = "" }: Props) {
  const t = useTranslations("yahtzee.stepper");
  const currentIndex = steps.findIndex((step) => step.id === currentStep);

  return (
    <nav className={`${styles.stepper} ${className}`} aria-label={ariaLabel}>
      <ol className={styles.steps}>
        {steps.map((step, index) => {
          const completed = index < currentIndex;
          const current = index === currentIndex;

          return (
            <li
              key={step.id}
              className={styles.step}
              aria-current={current ? "step" : undefined}
              aria-label={t(completed ? "completed" : current ? "current" : "upcoming", { label: step.label })}
            >
              <div className={styles.progress}>
                <span
                  className={`${styles.marker} ${completed ? styles.completedMarker : ""} ${current ? styles.currentMarker : ""}`}
                  aria-hidden="true"
                >
                  {completed ? <FontAwesomeIcon icon={faCheck} /> : index + 1}
                </span>
                {index < steps.length - 1 && (
                  <span
                    className={`${styles.connector} ${completed ? styles.completedConnector : ""}`}
                    aria-hidden="true"
                  />
                )}
              </div>
              <span className={`${styles.label} ${completed ? styles.completedLabel : ""} ${current ? styles.currentLabel : ""}`}>
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
