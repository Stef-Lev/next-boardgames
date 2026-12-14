import Image from "next/image";
import Link from "next/link";
import styles from "./Brand.module.css";

type Props = {
  name: string;
  caption: string;
  logoSrc: string;
  href?: string;
  ariaLabel?: string;
  titleAs?: "h1" | "span";
  responsive?: "standard" | "compact" | "none";
  className?: string;
};

export default function Brand({
  name, caption, logoSrc, href = "/", ariaLabel, titleAs: Title = "span", responsive = "standard", className = "",
}: Props) {
  return (
    <Link className={`${styles.brand} ${responsive === "none" ? "" : styles[responsive]} ${className}`} href={href} aria-label={ariaLabel}>
      <Image className={styles.logo} src={logoSrc} alt="" width={42} height={42} />
      <div>
        <span className={styles.caption}>{caption}</span>
        <Title className={styles.title}>{name}<span className={styles.accent}>.</span></Title>
      </div>
    </Link>
  );
}
