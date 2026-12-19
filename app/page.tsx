import { useTranslations } from "next-intl";
import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  const shared = useTranslations("shared");
  const t = useTranslations("shared.home");
  const yahtzee = useTranslations("yahtzee");
  const othello = useTranslations("othello");
  const connect4 = useTranslations("connect4");
  const battleship = useTranslations("battleship");
  const games = [
    { id: "yahtzee", className: styles.yahtzee, content: yahtzee, href: "/yahtzee/single", multiplayerHref: "/yahtzee/multi" },
    { id: "othello", className: styles.othello, content: othello, href: "/othello/single", multiplayerHref: "/othello/multi" },
    { id: "battleship", className: styles.battleship, content: battleship, href: "/battleship/single", multiplayerHref: "/battleship/multi" },
    { id: "connect4", className: styles.connect4, content: connect4, href: "/connect-4/single", multiplayerHref: "/connect-4/multi" },
  ];

  return (
    <main className={styles.pageShell}>
      <div className={styles.content}>
        <header className={styles.topbar}>
          <Link className={styles.wordmark} href="/" aria-label={shared("metadata.title")}>
            <span className={styles.wordmarkIcon} aria-hidden="true">
              <span /><span /><span /><span />
            </span>
            <span>{shared("metadata.title")}</span>
          </Link>
          <p className={styles.topNote}>
            <span className={styles.statusDot} aria-hidden="true" />
            {t("topNote")}
          </p>
        </header>

        <section className={styles.intro} aria-labelledby="page-title">
          <p className={styles.eyebrow}>{t("eyebrow")}</p>
          <h1 className={styles.title} id="page-title">
            {t("titleLead")}<br /><em>{t("titleEmphasis")}</em>
          </h1>
          <p className={styles.description}>{t("description")}</p>
        </section>

        <section className={styles.games} aria-label={t("collection")}>
          {games.map(({ id, className, content: game, href, multiplayerHref }, index) => (
            <article className={`${styles.gameCard} ${className}`} key={id}>
              <div className={styles.gameArt} aria-hidden="true">
                {id === "yahtzee" && (
                  <span className={styles.die}>
                    <i className={styles.pipOne} /><i className={styles.pipTwo} />
                    <i className={styles.pipThree} /><i className={styles.pipFour} />
                    <i className={styles.pipFive} />
                  </span>
                )}
                {id === "othello" && (
                  <span className={styles.othelloBoard}>
                    <i className={styles.discDark} /><i className={styles.discLight} />
                    <i className={styles.discLight} /><i className={styles.discDark} />
                  </span>
                )}
                {id === "battleship" && (
                  <span className={styles.battleshipGrid}>
                    <i className={styles.shipOne} /><i className={styles.shipTwo} />
                    <i className={styles.shotOne} /><i className={styles.shotTwo} />
                  </span>
                )}
                {id === "connect4" && (
                  <span className={styles.connect4Board}>
                    <i className={styles.connect4Red} /><i className={styles.connect4Yellow} />
                    <i className={`${styles.connect4Red} ${styles.connect4Three}`} />
                    <i className={`${styles.connect4Yellow} ${styles.connect4Four}`} />
                  </span>
                )}
                <span className={styles.artCaption}>{game("name")}</span>
              </div>
              <div className={styles.gameInfo}>
                <h2>{game("name")}</h2>
                <p className={styles.gameDescription}>{game("homeDescription")}</p>
                <div className={styles.gameActions}>
                  <Link className={styles.playButton} href={href} aria-label={t("playGame", { game: game("name") })}>
                    <span>{t("play")}</span><span className={styles.buttonArrow} aria-hidden="true">↗</span>
                  </Link>
                  <Link className={styles.friendLink} href={multiplayerHref} aria-label={t("playMultiplayerGame", { game: game("name") })}>
                    {t("playMultiplayer")}
                  </Link>
                </div>
              </div>
              <span className={styles.cardNumber} aria-hidden="true">0{index + 1}</span>
            </article>
          ))}
        </section>

        <footer className={styles.footer}>
          <span>{t("footerTagline")}</span>
          <span className={styles.footerDivider} aria-hidden="true">✳</span>
          <span>{t("footerDetails")}</span>
        </footer>
      </div>
    </main>
  );
}
