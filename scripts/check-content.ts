// npm run check:content — валидатор сценария (SPEC §14)
import fs from "node:fs";
const dir = new URL("../src/content/case001/", import.meta.url);
const read = (f: string) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
const C = read("case.json");
const ru: Record<string, string> = read("text.ru.json");
const ky: Record<string, string> = read("text.ky.json");
const uiRu: Record<string, string> = JSON.parse(fs.readFileSync(new URL("../src/i18n/ru.json", import.meta.url), "utf8"));
const uiKy: Record<string, string> = JSON.parse(fs.readFileSync(new URL("../src/i18n/lang/ky.json", import.meta.url), "utf8"));
const uiEn: Record<string, string> = JSON.parse(fs.readFileSync(new URL("../src/i18n/lang/en.json", import.meta.url), "utf8"));
const errors: string[] = [];
const err = (m: string) => errors.push(m);

// 1. Все textKey есть в ru и ky
const keys = new Set<string>();
const walk = (o: unknown) => {
  if (Array.isArray(o)) return o.forEach(walk);
  if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) {
    if (/Key$/.test(k) && typeof v === "string") keys.add(v);
    else walk(v);
  }
};
walk(C);
C.searchSuggestKeys.forEach((k: string) => keys.add(k));
Object.values(C.hints as Record<string, string>).forEach((k) => keys.add(k));
for (const k of keys) { if (!(k in ru)) err(`ru: нет ключа ${k}`); if (!(k in ky)) err(`ky: нет ключа ${k}`); }
for (const k of Object.keys(uiRu)) { if (!(k in uiKy)) err(`i18n ky: нет ключа ${k}`); if (!(k in uiEn)) err(`i18n en: нет ключа ${k}`); }

// 2. Все id в условиях/эффектах существуют
const nodeIds = new Set(C.nodes.map((n: any) => n.id));
const evIds = new Set(C.evidence.map((e: any) => e.id));
const actIds = new Set(C.actions.map((a: any) => a.id));
const chatIds = new Set(C.chats.map((c: any) => c.id));
const charIds = new Set(C.characters.map((c: any) => c.id));
const checkCond = (c: any, where: string): void => {
  if (!c) return;
  if (c.all) return c.all.forEach((x: any) => checkCond(x, where));
  if (c.any) return c.any.forEach((x: any) => checkCond(x, where));
  if (c.not) return checkCond(c.not, where);
  if (c.opened && !evIds.has(c.opened)) err(`${where}: нет улики ${c.opened}`);
  if (c.decision) { const n = c.decision.split(":")[0]; if (n !== "action" && !nodeIds.has(n)) err(`${where}: нет узла ${n}`); }
  if (c.flag && !C.flags.some((f: any) => f.id === c.flag)) err(`${where}: нет флага ${c.flag}`);
};
const targets = new Set<string>([C.startNode, ...C.injects]);
const checkEff = (effs: any[], where: string) => effs.forEach((e) => {
  if (e.goto) { targets.add(e.goto); if (!nodeIds.has(e.goto)) err(`${where}: goto в несуществующий ${e.goto}`); }
  if (e.unlock && !evIds.has(e.unlock)) err(`${where}: unlock несуществующей ${e.unlock}`);
  if (e.ending && !C.endings.some((x: any) => x.id === e.ending)) err(`${where}: нет концовки ${e.ending}`);
});
for (const n of C.nodes) {
  checkCond(n.after, n.id); checkEff(n.effects ?? [], n.id);
  for (const m of n.messages ?? []) {
    if (!chatIds.has(m.chat)) err(`${n.id}: нет чата ${m.chat}`);
    if (!charIds.has(m.from)) err(`${n.id}: нет персонажа ${m.from}`);
    if (m.ev && !evIds.has(m.ev)) err(`${n.id}: нет улики ${m.ev}`);
    for (const a of [m.forward, m.report]) if (a && !actIds.has(a)) err(`${n.id}: нет действия ${a}`);
  }
  for (const ch of n.choices ?? []) { checkEff(ch.effects, `${n.id}.${ch.id}`); if (ch.next) { targets.add(ch.next); if (!nodeIds.has(ch.next)) err(`${n.id}: next ${ch.next}`); } }
  // 4. У каждой сцены с выбором есть «промолчать/выйти»
  if (n.choices?.length && !n.choices.some((c: any) => c.silent || c.id === "leave" || c.id === "block")) err(`${n.id}: нет безопасного выхода/«промолчать»`);
}
for (const a of C.actions) { checkCond(a.available, a.id); checkEff(a.effects, a.id); }
for (const t of C.triggers) { checkCond(t.when, t.id); checkEff(t.do, t.id); }
for (const e of C.endings) checkCond(e.when, e.id);
for (const e of C.evidence) { checkCond(e.unlock, e.id); for (const b of e.blocks ?? []) { if (b.action && !actIds.has(b.action)) err(`${e.id}: нет действия ${b.action}`); } }
for (const f of C.flags) if (!evIds.has(f.evidenceId)) err(`${f.id}: нет улики`);
for (const s of C.search) for (const r of s.results) if (!evIds.has(r.evidence)) err(`search ${s.id}: нет улики ${r.evidence}`);

// 3. Недостижимые узлы (нет at/after и никто не ведёт)
for (const n of C.nodes) if (!n.at && !n.after && !targets.has(n.id)) err(`недостижимый узел ${n.id}`);
// Нет тупиков: есть концовка-фоллбэк
if (!C.endings.some((e: any) => e.when && e.when.all && e.when.all.length === 0)) err("нет концовки-фоллбэка: из некоторых состояний нет пути к концовке");

// 5. Безопасность контента
const block = fs.readFileSync(new URL("../src/content/blocklist.txt", import.meta.url), "utf8")
  .split("\n").map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#"));
const scan = (dict: Record<string, string>, name: string) => {
  for (const [k, v] of Object.entries(dict)) { const low = v.toLowerCase(); for (const w of block) if (low.includes(w)) err(`blocklist: «${w}» в ${name}:${k}`); if (/https?:\/\//.test(v)) err(`внешняя ссылка в ${name}:${k}`); }
};
scan(ru, "text.ru"); scan(uiRu, "i18n.ru");
const v2 = (f: string) => JSON.parse(fs.readFileSync(new URL(`../src/content/v2/${f}`, import.meta.url), "utf8"));
scan(v2("story.ru.json"), "v2.story"); scan(v2("prologue.ru.json"), "v2.prologue"); scan(v2("night.ru.json"), "v2.night");
for (const [name, d] of [["ky", uiKy], ["en", uiEn]] as const) {
  for (const k of [...Object.keys(v2("story.ru.json")), ...Object.keys(v2("prologue.ru.json")), ...Object.keys(v2("night.ru.json"))]) if (!(k in d)) err(`${name}: нет перевода ${k}`);
}

const unchecked = 0;
console.log(`Ключей: ${keys.size}, узлов: ${C.nodes.length}, улик: ${C.evidence.length}, флагов: ${C.flags.length}`);
console.log(`Языки: ru, ky (${Object.keys(uiKy).length} строк), en (${Object.keys(uiEn).length} строк)`);
if (errors.length) { console.error(errors.join("\n")); console.error(`\n✗ Ошибок: ${errors.length}`); process.exit(1); }
console.log("✓ Контент в порядке");
