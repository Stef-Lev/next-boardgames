import type { ShipName } from "../../../lib/battleship/battleship";

type Props = {
  name: ShipName;
  vertical?: boolean;
  highlighted?: boolean;
  className?: string;
};

const silhouettes: Record<ShipName, string> = {
  Carrier: "M3 9 H67 V7 H71 V4 H74 V2 H77 V4 H81 L83 7 H95 L97 9 L94 14 L89 17 H15 L10 15 L7 12 Z",
  Battleship: "M3 9 L13 11 H20 V9 H24 L26 8 H32 L34 10 H40 V8 H44 V5 H47 V3 H50 V5 H55 V7 H59 L62 10 H68 L70 8 H76 L78 10 H94 L97 9 L94 14 L89 17 H16 L10 15 L7 12 Z",
  Cruiser: "M3 9 L13 11 H25 L27 9 H33 V7 H39 V5 H43 V3 H46 V5 H51 L53 8 H59 V6 H63 L65 10 H76 L78 8 H83 L85 10 H95 L97 9 L94 14 L89 17 H16 L10 15 L7 12 Z",
  Submarine: "M3 12 C3 9 8 8 15 8 H40 L42 5 H45 V3 H47 V5 H54 L57 8 H83 L90 9 L95 6 V10 L98 11 V13 L95 14 V17 L90 15 L83 17 H15 C8 17 3 15 3 12 Z",
  Destroyer: "M3 9 L14 11 H25 L28 9 H34 V7 H39 V5 H43 V3 H46 V5 H52 L54 8 H60 V6 H64 L66 10 H79 L81 8 H86 L88 10 H95 L97 9 L94 14 L89 17 H16 L10 15 L7 12 Z",
};

export default function ShipIcon({ name, vertical = false, highlighted = false, className }: Props) {
  return (
    <svg className={className} viewBox={vertical ? "0 0 20 100" : "0 0 100 20"} preserveAspectRatio="none" aria-hidden="true">
      <g transform={vertical ? "translate(20 0) rotate(90)" : undefined}>
        <path d={silhouettes[name]} fill={highlighted ? "#c94e4e88" : "#cbd8d2"}
          stroke={highlighted ? "#ffb1a8" : "#394e4b"} strokeWidth="1.5" strokeLinejoin="round" />
        {!highlighted && <>
          <path d={name === "Submarine" ? "M9 13.8 H83" : "M12 13.8 H91"} fill="none" stroke="#718982" strokeWidth="1.2" strokeLinecap="round" />
          {name === "Carrier" ? <>
            <path d="M12 9.5 H63 M15 11 H57" fill="none" stroke="#718982" strokeWidth=".7" strokeDasharray="3 2" />
            <path d="M18 15.5 H65 M70 9 H91" fill="none" stroke="#edf2ed" strokeWidth=".7" />
            <path d="M74 6 H80" fill="none" stroke="#536e67" strokeWidth="1" />
          </> : name === "Submarine" ? <>
            <path d="M42 8 H57 M47 6.5 H53" fill="none" stroke="#536e67" strokeWidth="1" />
            <path d="M18 10.5 H31 M62 10.5 H75" fill="none" stroke="#edf2ed" strokeWidth=".8" strokeDasharray="2 1.5" />
            <circle cx="37" cy="11.5" r=".8" fill="#536e67" />
            <circle cx="60" cy="11.5" r=".8" fill="#536e67" />
          </> : <>
            <path d="M18 11.6 H37 M65 11.6 H87" fill="none" stroke="#edf2ed" strokeWidth=".7" />
            <path d="M43 8 H53" fill="none" stroke="#536e67" strokeWidth="1.2" />
            <path d="M47 6 H51" fill="none" stroke="#edf2ed" strokeWidth=".7" />
            <circle cx="27" cy="12.2" r=".75" fill="#536e67" />
            <circle cx="31" cy="12.2" r=".75" fill="#536e67" />
            <circle cx="70" cy="12.2" r=".75" fill="#536e67" />
            <circle cx="74" cy="12.2" r=".75" fill="#536e67" />
            {name === "Battleship" && <path d="M21 9 H17 M72 9 H68" fill="none" stroke="#536e67" strokeWidth=".8" />}
          </>}
        </>}
      </g>
    </svg>
  );
}
