import { useSyncExternalStore } from "react";
import ruUi from "./ru.json";
import ruCase from "../content/case001/text.ru.json";
import ruStory from "../content/v2/story.ru.json";
import ruPrologue from "../content/v2/prologue.ru.json";
import ruNight from "../content/v2/night.ru.json";
import kyAll from "./lang/ky.json";
import enAll from "./lang/en.json";

export type Lang = "ky" | "ru" | "en";
export const LANGS: Lang[] = ["ky", "ru", "en"];
const ru: Record<string, string> = { ...ruCase, ...ruUi, ...ruStory, ...ruPrologue, ...ruNight };
const dicts: Record<Lang, Record<string, string>> = { ru, ky: { ...ru, ...kyAll }, en: { ...ru, ...enAll } };
const KEY = "ddkg.lang";
const read = (): Lang | null => { try { const v = sessionStorage.getItem(KEY) as Lang | null; return v && LANGS.includes(v) ? v : null; } catch { return null; } };
let lang: Lang = read() ?? "ru";
const subs = new Set<() => void>();
document.documentElement.lang = lang;

export const langChosen = () => read() !== null;
export function setLang(l: Lang) { lang = LANGS.includes(l) ? l : "ru"; try { sessionStorage.setItem(KEY, lang); } catch { /* */ } document.documentElement.lang = lang; subs.forEach((f) => f()); }
export function getLang() { return lang; }
export function t(key: string): string { return dicts[lang][key] ?? dicts.ru[key] ?? key; }
export function useLang(): Lang { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang); }
/** Локаль для дат и чисел. */
export const locale = () => ({ ky: "ky-KG", ru: "ru-RU", en: "en-US" })[lang];
