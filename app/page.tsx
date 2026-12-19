import { useTranslations } from "next-intl";
import Link from "next/link";

export default function Home() {
  const t = useTranslations("shared.home");
  const yahtzee = useTranslations("yahtzee");
  const othello = useTranslations("othello");
  const connect4 = useTranslations("connect4");
  const battleship = useTranslations("battleship");
  const games = [yahtzee, othello, connect4, battleship].map((game, index) => ({
    name: game("name"), description: game("homeDescription"),
    href: ["/yahtzee/single", "/othello/single", "/connect-4/single", "/battleship/single"][index],
    multiplayerHref: ["/yahtzee/multi", "/othello/multi", "/connect-4/multi", "/battleship/multi"][index],
  }));
  return (
    <main className="container">
      <header className="intro">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1>{t("title")}</h1>
        <p>{t("description")}</p>
      </header>

      <section aria-labelledby="games-heading">
        <div className="section-heading">
          <h2 id="games-heading">{t("collection")}</h2>
          <span>{t("playModes")}</span>
        </div>
        <ul className="games">
          {games.map((game, index) => (
            <li className="game" key={game.name}>
              <span className="game-number">0{index + 1}</span>
              <h3>{game.name}</h3>
              <p>{game.description}</p>
              <div className="game-actions">
                <Link className="status" href={game.href} aria-label={t("playGame", { game: game.name })}>{t("play")}</Link>
                <Link className="status" href={game.multiplayerHref} aria-label={t("playMultiplayerGame", { game: game.name })}>{t("playMultiplayer")}</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
