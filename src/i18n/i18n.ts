import { useSyncExternalStore } from "react";
import ruUi from "./ru.json";
import kyUi from "./ky.json";
import ruCase from "../content/case001/text.ru.json";
import kyCase from "../content/case001/text.ky.json";
import ruStory from "../content/v2/story.ru.json";

export type Lang = "ru" | "ky";
const dicts: Record<Lang, Record<string, string>> = {
  ru: { ...ruCase, ...ruUi, ...ruStory },
  ky: { ...kyCase, ...kyUi },
};
let lang: Lang = (sessionStorage.getItem("ddkg.lang") as Lang) || "ru";
const subs = new Set<() => void>();

export function setLang(l: Lang) { lang = l; sessionStorage.setItem("ddkg.lang", l); document.documentElement.lang = l; subs.forEach((f) => f()); }
export function getLang() { return lang; }
export function t(key: string): string { return dicts[lang][key] ?? dicts.ru[key] ?? key; }
export function useLang(): Lang { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang); }
