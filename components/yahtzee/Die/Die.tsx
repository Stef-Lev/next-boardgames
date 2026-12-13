import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { Die as DieState } from "../../../lib/yahtzee/yahtzee";
import styles from "./Die.module.css";

type Props = {
  die: DieState;
  disabled: boolean;
  onToggle: (id: number) => void;
  className?: string;
};

const faces = [
  { name: "one", pips: [4] },
  { name: "two", pips: [0, 8] },
  { name: "three", pips: [0, 4, 8] },
  { name: "four", pips: [0, 2, 6, 8] },
  { name: "five", pips: [0, 2, 4, 6, 8] },
  { name: "six", pips: [0, 2, 3, 5, 6, 8] },
] as const;

export default function Die({ die, disabled, onToggle, className = "" }: Props) {
  const t = useTranslations("yahtzee.die");
  const animationRef = useRef<HTMLSpanElement>(null);
  const previous = useRef({ value: die.value, rollId: die.rollId });

  useEffect(() => {
    const element = animationRef.current;
    if (die.value === null || die.rollId !== previous.current.rollId) {
      element?.getAnimations().forEach((animation) => animation.cancel());
      if (die.value !== null && die.value === previous.current.value) {
        element?.animate(
          [{ transform: "rotateX(0deg)" }, { transform: "rotateX(720deg)" }],
          { duration: 1000, easing: "ease" }
        );
      }
    }
    previous.current = { value: die.value, rollId: die.rollId };
  }, [die.value, die.rollId]);

  return (
    <button
      type="button"
      className={`${styles.button} ${die.held ? styles.held : ""} ${className}`}
      onClick={() => onToggle(die.id)}
      disabled={disabled}
      aria-pressed={die.held}
      aria-label={t(die.held ? "held" : "value", { number: die.id + 1, value: die.value ?? t("notRolled") })}
    >
      <span className={styles.animation} ref={animationRef}>
        <span className={`${styles.dice} ${die.value !== null ? styles[`show${die.value}`] : styles.unrolled}`}>
          {faces.map((face) => (
            <span key={face.name} className={`${styles.side} ${styles[face.name]}`}>
              {Array.from({ length: 9 }, (_, index) => (
                <span key={index} className={face.pips.some((pip) => pip === index) ? styles.pip : ""} />
              ))}
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}
