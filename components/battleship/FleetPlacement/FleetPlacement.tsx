import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useTranslations } from "next-intl";
import { FLEET, type Ship, type ShipName } from "../../../lib/battleship/battleship";
import ShipIcon from "../ShipIcon/ShipIcon";
import styles from "./FleetPlacement.module.css";

type Props = {
  ships: Ship[];
  selected: string | null;
  dragged: string | null;
  cellSize: number;
  onSelect: (name: string) => void;
  onReturn: (name: string) => void;
  className?: string;
};

function UnplacedShip({ name, length, selected, cellSize, onSelect }: {
  name: ShipName;
  length: number;
  selected: boolean;
  cellSize: number;
  onSelect: (name: string) => void;
}) {
  const t = useTranslations("battleship.fleet");
  const ships = useTranslations("battleship.ships");
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: name, data: { source: "fleet" } });
  return (
    <button ref={setNodeRef} {...attributes} {...listeners} type="button" onClick={() => onSelect(name)}
      aria-label={t("unplaced", { name: ships(name), length })} aria-pressed={selected}
      className={`${styles.shipButton} ${isDragging ? styles.dragging : ""}`}
      style={{ width: cellSize * length, height: cellSize }}>
      <ShipIcon name={name} />
    </button>
  );
}

function ReturnSlot({ name, length, dragged, cellSize, onReturn }: {
  name: ShipName;
  length: number;
  dragged: string | null;
  cellSize: number;
  onReturn: (name: string) => void;
}) {
  const t = useTranslations("battleship.fleet");
  const ships = useTranslations("battleship.ships");
  const { setNodeRef, isOver } = useDroppable({
    id: `fleet-${name}`,
    data: { fleetName: name },
    disabled: dragged !== name,
  });
  return (
    <button ref={setNodeRef} type="button" className={`${styles.placeholder} ${isOver ? styles.over : ""}`}
      style={{ width: cellSize * length, height: cellSize }}
      onClick={() => onReturn(name)} aria-label={t("return", { name: ships(name) })}>
      <ShipIcon name={name} />
    </button>
  );
}

export default function FleetPlacement({ ships, selected, dragged, cellSize, onSelect, onReturn, className = "" }: Props) {
  const t = useTranslations("battleship.fleet");
  const shipText = useTranslations("battleship.ships");
  return (
    <ul className={`${styles.fleet} ${className}`}>
      {FLEET.map((ship) => {
        const placed = ships.some((item) => item.name === ship.name);
        return (
          <li key={ship.name} className={styles.item}>
            <div className={styles.label}><strong>{shipText(ship.name)}</strong><span>{placed ? t("onBoard") : t("squares", { length: ship.length })}</span></div>
            {placed
              ? <ReturnSlot {...ship} dragged={dragged} cellSize={cellSize} onReturn={onReturn} />
              : <UnplacedShip {...ship} selected={selected === ship.name} cellSize={cellSize} onSelect={onSelect} />}
          </li>
        );
      })}
    </ul>
  );
}
