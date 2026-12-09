import { useCallback, useState } from "react";
import type { Mode, MovementSpeed } from "./engine/game";

export interface Preferences {
  sfx: boolean;
  music: boolean;
  sfxVolume: number;
  musicVolume: number;
  speed: MovementSpeed;
  forceSix: boolean;
  piecesKill: boolean;
  quizEnabled: boolean;
  boardTheme: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  mode: Mode;
  mapName: string;
  winnerName: string;
  winnerIcon: number;
  rounds: number;
  players: {
    name: string;
    icon: number;
    pos: number;
    correct: number;
    total: number;
  }[];
}

const KEYS = {
  sfx: "utg-sfx",
  music: "utg-music",
  sfxVolume: "utg-sfx-vol",
  musicVolume: "utg-music-vol",
  legacySound: "utg-sound",
  speed: "utg-speed",
  forceSix: "utg-force-six",
  piecesKill: "utg-pieces-kill",
  quizEnabled: "utg-quiz",
  boardTheme: "utg-board-theme",
  history: "utg-history",
} as const;

function readBool(key: string, fallback: boolean, legacyKey?: string): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) return raw === "true";
    if (legacyKey) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) return legacy === "true";
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function readVolume(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(0, Math.min(100, Math.round(parsed)));
  } catch {
    return fallback;
  }
}

function readSpeed(): MovementSpeed {
  try {
    const raw = localStorage.getItem(KEYS.speed);
    if (raw === "slow" || raw === "medium" || raw === "fast") return raw;
  } catch {
    /* Private storage may be unavailable. */
  }
  return "slow";
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Private storage may be unavailable. */
  }
}

function readThemeIndex(): number {
  try {
    const raw = localStorage.getItem(KEYS.boardTheme);
    if (raw === null) return 0;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 5) return 0;
    return parsed;
  } catch {
    return 0;
  }
}

export function loadPreferences(): Preferences {
  return {
    sfx: readBool(KEYS.sfx, true, KEYS.legacySound),
    music: readBool(KEYS.music, true, KEYS.legacySound),
    sfxVolume: readVolume(KEYS.sfxVolume, 80),
    musicVolume: readVolume(KEYS.musicVolume, 50),
    speed: readSpeed(),
    forceSix: readBool(KEYS.forceSix, false),
    piecesKill: readBool(KEYS.piecesKill, false),
    quizEnabled: readBool(KEYS.quizEnabled, true),
    boardTheme: readThemeIndex(),
  };
}

export function usePreferences() {
  const [prefs, setPrefs] = useState<Preferences>(loadPreferences);

  const updatePref = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPrefs((prev) => {
        const next = { ...prev, [key]: value };
        writeStorage(KEYS[key], String(value));
        return next;
      });
    },
    [],
  );

  const toggleAllAudio = useCallback(() => {
    setPrefs((prev) => {
      const enable = !(prev.sfx || prev.music);
      writeStorage(KEYS.sfx, String(enable));
      writeStorage(KEYS.music, String(enable));
      return { ...prev, sfx: enable, music: enable };
    });
  }, []);

  return { prefs, updatePref, toggleAllAudio };
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory()].slice(0, 20);
  writeStorage(KEYS.history, JSON.stringify(next));
  return next;
}

export function clearHistoryStorage(): HistoryEntry[] {
  writeStorage(KEYS.history, "[]");
  return [];
}
