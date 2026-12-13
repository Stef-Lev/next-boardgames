import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import styles from "./Brand.module.css";

export default function Brand({ className = "" }: { className?: string }) {
  const t = useTranslations("connect4");
  return (
    <Link className={`${styles.brand} ${className}`} href="/">
      <Image className={styles.logo} src="/images/connect-4/logo.svg" alt="" width={42} height={42} />
      <span>{t("brandName")}<small>{t("caption")}</small></span>
    </Link>
  );
}
