import { createContext, useContext } from "react";
import type { SaveData, StatKey } from "./gacha";

export interface Game {
  save: SaveData;
  toggleFav: (id: string) => void;
  /** Trade spare copies of these cards, or of every card. */
  trade: (ids?: string[]) => void;
  count: (k: StatKey) => void;
}

export const GameContext = createContext<Game | null>(null);
export const useGame = () => useContext(GameContext)!;
