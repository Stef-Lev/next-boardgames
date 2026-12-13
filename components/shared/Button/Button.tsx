import Link from "next/link";
import type { ComponentProps, ComponentPropsWithoutRef } from "react";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "text";

type Props = ComponentPropsWithoutRef<"button"> & {
  variant?: Variant;
};

export default function Button({ variant = "primary", type = "button", className = "", ...props }: Props) {
  return <button {...props} type={type} data-variant={variant} className={`${styles.button} ${styles[variant]} ${className}`} />;
}

type LinkProps = ComponentProps<typeof Link> & { variant?: Variant };

export function ButtonLink({ variant = "primary", className = "", ...props }: LinkProps) {
  return <Link {...props} data-variant={variant} className={`${styles.button} ${styles[variant]} ${className}`} />;
}
