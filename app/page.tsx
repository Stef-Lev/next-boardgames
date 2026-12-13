const games = [
  { name: "Yahtzee", description: "Roll the dice and build your best score." },
  { name: "Othello", description: "Outflank your opponent, one move at a time." },
  { name: "Connect 4", description: "Line up four discs before your opponent does." },
  { name: "Battleship", description: "Position your fleet and find the enemy ships." },
];

export default function Home() {
  return (
    <main className="container">
      <header className="intro">
        <p className="eyebrow">A collection in the making</p>
        <h1>Board games, together.</h1>
        <p>
          One place for four games. The collection is being built; the games
          are not yet playable here.
        </p>
      </header>

      <section aria-labelledby="games-heading">
        <div className="section-heading">
          <h2 id="games-heading">The collection</h2>
          <span>Coming soon</span>
        </div>
        <ul className="games">
          {games.map((game, index) => (
            <li className="game" key={game.name}>
              <span className="game-number">0{index + 1}</span>
              <h3>{game.name}</h3>
              <p>{game.description}</p>
              <span className="status">Not yet integrated</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
