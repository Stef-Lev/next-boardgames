"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Button from "../../../components/shared/Button/Button";
import ColorPicker from "../../../components/shared/ColorPicker/ColorPicker";
import PageCard from "../../../components/shared/PageCard/PageCard";
import Disc from "../../../components/connect-4/Disc/Disc";
import GamePanel from "../../../components/connect-4/GamePanel/GamePanel";
import { cpuMove, getOutcome, newGame, playMove, type Player } from "../../../lib/connect-4/connect4";

export default function SinglePage() {
  const t = useTranslations("connect4.single");
  const colors = useTranslations("connect4.examples");
  const picker = useTranslations("shared.colorPicker");
  const [started, setStarted] = useState(false);
  const [humanColor, setHumanColor] = useState<Player>(1);
  const [game, setGame] = useState(newGame);
  const cpuColor: Player = humanColor === 1 ? 2 : 1;
  const outcome = getOutcome(game, humanColor);

  useEffect(() => {
    if (!started || game.turn !== cpuColor || outcome) return;
    const timer = window.setTimeout(() => setGame((current) => current === game ? playMove(current, cpuMove(current)) : current), 450);
    return () => window.clearTimeout(timer);
  }, [started, game, cpuColor, outcome]);

  if (!started) return (
    <PageCard eyebrow={t("eyebrow")} title={<>{t("title")}<br /><em>{t("titleEmphasis")}</em></>} intro={t("intro")}>
      <ColorPicker label={picker("label")} value={humanColor} onChange={setHumanColor} options={[
        { value: 1, name: colors("red"), hint: picker("first"), icon: <Disc color={1} /> },
        { value: 2, name: colors("yellow"), hint: picker("second"), icon: <Disc color={2} /> },
      ]} />
      <Button onClick={() => { setGame(newGame()); setStarted(true); }}>{t("start")}</Button>
    </PageCard>
  );

  const status = outcome ? t(outcome) : game.turn === humanColor
    ? t("yourTurn", { color: colors(humanColor === 1 ? "red" : "yellow") }) : t("cpuThinking");
  return <GamePanel eyebrow={t("gameEyebrow")} title={<>{t("gameTitle")} <em>{t("gameTitleEmphasis")}</em></>}
    status={status} game={game} names={humanColor === 1 ? [t("you"), t("cpu")] : [t("cpu"), t("you")]}
    you={humanColor} disabled={game.turn !== humanColor}
    onMove={(column) => setGame((current) => playMove(current, column))}
    onNewGame={() => setGame(newGame())} />;
}
