import { create } from "zustand";
import {
  reduce,
  start,
  defaultRules,
  type Action,
  type Game,
  type GameRules,
  type Player,
  type Mode,
} from "./engine/game";
interface Session {
  game: Game | null;
  begin: (mode: Mode, map: number, players: Player[], rules?: GameRules) => void;
  act: (a: Action) => void;
  home: () => void;
}
export const useGame = create<Session>((set) => ({
  game: null,
  begin: (m, i, p, rules = defaultRules) => set({ game: start(m, i, p, rules) }),
  act: (a) =>
    set((s) =>
      s.game ? { game: reduce(s.game, a, Date.now(), Math.random) } : s,
    ),
  home: () => set({ game: null }),
}));
