import { createContext, useContext } from "react";
import type { Case, GameAction, GameState, Msg } from "../engine/types";

export type AppId = "home" | "soz" | "lenta" | "browser" | "search" | "contacts" | "notes" | "circle" | "settings";
export type Route = { app: AppId; arg?: string };

export type GameCtx = {
  c: Case;
  s: GameState;
  dispatch: (a: GameAction) => void;
  route: Route;
  go: (r: Route) => void;
  back: () => void;
  toast: (key: string) => void;
  visible: (chat: string) => Msg[]; // показанные сообщения
  typing: Record<string, boolean>;
  unread: (chat: string) => number;
  markRead: (chat: string) => void;
  fx: (id: string) => string; // " focus" если элемент — текущая цель внимания
  sound: boolean;
  setSound: (v: boolean) => void;
};
export const Ctx = createContext<GameCtx>(null as unknown as GameCtx);
export const useGame = () => useContext(Ctx);

export function charName(c: Case, id: string) { return c.characters.find((x) => x.id === id)?.nameKey ?? id; }
export function charAvatar(c: Case, id: string) { return c.characters.find((x) => x.id === id)?.avatar ?? "#555,#333"; }
export function grad(a: string) { const [x, y] = a.split(","); return `linear-gradient(135deg, ${x}, ${y ?? x})`; }
