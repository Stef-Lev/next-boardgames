import { useTranslations } from "next-intl";

export default function Home() {
  const t = useTranslations("shared.home");
  const yahtzee = useTranslations("yahtzee");
  const othello = useTranslations("othello");
  const connect4 = useTranslations("connect4");
  const battleship = useTranslations("battleship");
  const games = [yahtzee, othello, connect4, battleship].map((game) => ({
    name: game("name"), description: game("homeDescription"),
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
          <span>{t("comingSoon")}</span>
        </div>
        <ul className="games">
          {games.map((game, index) => (
            <li className="game" key={game.name}>
              <span className="game-number">0{index + 1}</span>
              <h3>{game.name}</h3>
              <p>{game.description}</p>
              <span className="status">{t("notIntegrated")}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
