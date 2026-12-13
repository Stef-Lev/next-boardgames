import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useTranslations } from "next-intl";
import type { RefObject } from "react";
import { cells, coordinate, isSunk, samePosition, SIZE, type Board, type Position, type Ship } from "../../../lib/battleship/battleship";
import ShipIcon from "../ShipIcon/ShipIcon";
import styles from "./SeaBoard.module.css";

type Props = {
  board: Board;
  reveal: boolean;
  highlightSunk?: boolean;
  disabled: boolean;
  onSelect?: (position: Position) => void;
  label: string;
  placement?: boolean;
  preview?: { cells: Position[]; valid: boolean } | null;
  selectedShip?: string | null;
  onSelectShip?: (name: string) => void;
  boardRef?: RefObject<HTMLDivElement | null>;
  className?: string;
};

function shipStyle(ship: Ship) {
  const vertical = ship.orientation === "vertical";
  return {
    left: `${ship.start.col * 10}%`, top: `${ship.start.row * 10}%`,
    width: `${(vertical ? 1 : ship.length) * 10}%`, height: `${(vertical ? ship.length : 1) * 10}%`,
  };
}

function MovableShip({ ship, selected, onSelect }: { ship: Ship; selected: boolean; onSelect?: (name: string) => void }) {
  const t = useTranslations("battleship.seaBoard");
  const ships = useTranslations("battleship.ships");
  const orientations = useTranslations("battleship.orientation");
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: ship.name, data: { source: "board" } });
  return (
    <button ref={setNodeRef} {...attributes} {...listeners} type="button"
      className={`${styles.ship} ${styles.movableShip} ${selected ? styles.selectedShip : ""} ${isDragging ? styles.draggingShip : ""}`}
      style={shipStyle(ship)} onClick={() => onSelect?.(ship.name)}
      aria-label={t("placedShip", { name: ships(ship.name), position: coordinate(ship.start), orientation: orientations(ship.orientation) })}
      aria-pressed={selected}>
      <ShipIcon name={ship.name} vertical={ship.orientation === "vertical"} />
    </button>
  );
}

function BoardCell({ position, board, reveal, disabled, onSelect, placement, preview }: {
  position: Position;
  board: Board;
  reveal: boolean;
  disabled: boolean;
  onSelect?: (position: Position) => void;
  placement: boolean;
  preview?: Props["preview"];
}) {
  const t = useTranslations("battleship.seaBoard");
  const ships = useTranslations("battleship.ships");
  const { setNodeRef } = useDroppable({
    id: `cell-${position.row}-${position.col}`,
    data: { position },
    disabled: !placement,
  });
  const shot = board.shots.find((item) => samePosition(item, position));
  const ship = board.ships.find((item) => (reveal || isSunk(item, board.shots)) && cells(item).some((cell) => samePosition(cell, position)));
  const isPreview = preview?.cells.some((cell) => samePosition(cell, position));
  const location = coordinate(position);
  const shotLabel = shot ? t(shot.hit ? "hit" : "miss") : "";
  const shipLabel = ship ? ships(ship.name) : "";
  const sunk = ship ? isSunk(ship, board.shots) : false;
  const label = ship
    ? sunk
      ? shot ? t("shotSunkShip", { position: location, shot: shotLabel, name: shipLabel }) : t("sunkShip", { position: location, name: shipLabel })
      : shot ? t("shotShip", { position: location, shot: shotLabel, name: shipLabel }) : t("ship", { position: location, name: shipLabel })
    : shot ? t("shot", { position: location, shot: shotLabel }) : location;
  return (
    <button ref={setNodeRef} type="button" className={`${styles.cell} ${shot?.hit ? styles.hit : shot ? styles.miss : ""} ${isPreview ? preview?.valid ? styles.valid : styles.invalid : ""}`}
      disabled={disabled || !!shot} onClick={() => onSelect?.(position)}
      aria-label={label}>
      {shot && <span aria-hidden="true">{shot.hit ? "•" : "×"}</span>}
    </button>
  );
}

export default function SeaBoard({ board, reveal, highlightSunk = false, disabled, onSelect, label, placement = false, preview, selectedShip, onSelectShip, boardRef, className = "" }: Props) {
  return (
    <div className={`${styles.boardFrame} ${className}`}>
      <div className={styles.columnLabels} aria-hidden="true">{Array.from({ length: SIZE }, (_, i) => <span key={i}>{i + 1}</span>)}</div>
      <div className={styles.boardRow}>
        <div className={styles.rowLabels} aria-hidden="true">{Array.from({ length: SIZE }, (_, i) => <span key={i}>{String.fromCharCode(65 + i)}</span>)}</div>
        <div ref={boardRef} className={styles.board} role="group" aria-label={label}>
          {board.ships.filter((ship) => reveal || isSunk(ship, board.shots)).map((ship) => {
            const vertical = ship.orientation === "vertical";
            const highlighted = highlightSunk && isSunk(ship, board.shots);
            if (placement) return <MovableShip key={ship.name} ship={ship} selected={selectedShip === ship.name} onSelect={onSelectShip} />;
            return (
              <div key={ship.name} className={styles.ship} style={shipStyle(ship)}>
                <ShipIcon name={ship.name} vertical={vertical} highlighted={highlighted} />
              </div>
            );
          })}
          {Array.from({ length: SIZE * SIZE }, (_, i) => {
            const position = { row: Math.floor(i / SIZE), col: i % SIZE };
            return (
              <BoardCell key={i} position={position} board={board} reveal={reveal} disabled={disabled} onSelect={onSelect} placement={placement} preview={preview} />
            );
          })}
        </div>
      </div>
    </div>
  );
}
