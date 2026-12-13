"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { faGear, faVolumeHigh, faVolumeXmark, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./AudioSettings.module.css";

type Props = {
  gameName: string;
  gameCaption: string;
  logoSrc: string;
  homeHref?: string;
  musicVolume: number;
  effectsVolume: number;
  onMusicVolumeChange: (volume: number) => void;
  onEffectsVolumeChange: (volume: number) => void;
  onToggleMusicMute: () => void;
  onToggleEffectsMute: () => void;
  onOpen?: () => void;
  className?: string;
  dialogClassName?: string;
};

export default function AudioSettings({
  gameName, gameCaption, logoSrc, homeHref = "/", musicVolume, effectsVolume,
  onMusicVolumeChange, onEffectsVolumeChange, onToggleMusicMute, onToggleEffectsMute, onOpen, className = "", dialogClassName = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const controls = [
    { key: "music", label: "Music", volume: musicVolume, change: onMusicVolumeChange, toggle: onToggleMusicMute },
    { key: "effects", label: "Sound effects", volume: effectsVolume, change: onEffectsVolumeChange, toggle: onToggleEffectsMute },
  ];

  return (
    <>
      <button ref={button} className={`${styles.settingsButton} ${className}`} type="button" aria-label="Audio settings"
        aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-dialog`}
        onClick={() => { dialog.current?.showModal(); setOpen(true); closeButton.current?.focus(); onOpen?.(); }}>
        <FontAwesomeIcon icon={faGear} aria-hidden="true" />
      </button>
      <dialog ref={dialog} id={`${id}-dialog`} className={`${styles.settingsOverlay} ${dialogClassName}`}
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            dialog.current?.close();
          }
        }}
        onClose={() => { setOpen(false); button.current?.focus(); }}>
        <header className={styles.settingsHeader}>
          <Link className={styles.brand} href={homeHref} aria-label={`${gameName} home`}>
            <Image className={styles.brandIcon} src={logoSrc} alt="" width={42} height={42} />
            <span><small>{gameCaption}</small><strong>{gameName}<span>.</span></strong></span>
          </Link>
          <button ref={closeButton} type="button" className={styles.settingsClose} aria-label="Close settings"
            onClick={() => dialog.current?.close()}>
            <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.settingsContent}>
          <p className={styles.eyebrow}>PREFERENCES</p>
          <h2 id={`${id}-title`}>Audio settings</h2>
          <p id={`${id}-description`} className={styles.settingsDescription}>Adjust the music and game sounds to your liking.</p>
          <div className={styles.volumeControls}>
            {controls.map(({ key, label, volume, change, toggle }) => (
              <div key={key} className={styles.volumeControl}>
                <div className={styles.volumeLabel}><label htmlFor={`${id}-${key}`}>{label}</label><span>{volume}%</span></div>
                <div className={styles.volumeControlRow}>
                  <button type="button" className={styles.volumeMuteButton}
                    aria-label={`${volume === 0 ? "Unmute" : "Mute"} ${label.toLowerCase()}`}
                    aria-pressed={volume === 0} onClick={toggle}>
                    <FontAwesomeIcon icon={volume === 0 ? faVolumeXmark : faVolumeHigh} aria-hidden="true" />
                  </button>
                  <input id={`${id}-${key}`} type="range" min="0" max="100" step="1" value={volume}
                    onChange={(event) => change(Number(event.currentTarget.value))} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
