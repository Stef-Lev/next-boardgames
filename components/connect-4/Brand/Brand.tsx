import Image from "next/image";
import Link from "next/link";
import styles from "./Brand.module.css";

export default function Brand({ className = "" }: { className?: string }) {
  return (
    <Link className={`${styles.brand} ${className}`} href="/">
      <Image className={styles.logo} src="/images/connect-4/logo.svg" alt="" width={42} height={42} />
      <span>CONNECT 4<small>THE FOUR-IN-A-ROW CLASSIC</small></span>
    </Link>
  );
}
