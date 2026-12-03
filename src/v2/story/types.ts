// Движок v2: глава = список «битов». Таймера нет — следующий бит наступает,
// когда игрок прочитал реплику, выполнил задачу или сделал выбор.

export type Cond =
  | { all: Cond[] } | { any: Cond[] } | { not: Cond }
  | { var: string; gte?: number; lte?: number }
  | { opened: string }
  | { marked: string; gte: number } // сколько отметок на улике
  | { flag: string } // верный флаг найден
  | { linked: [string, string] } // связь в блокноте
  | { chose: string }; // "choiceId:optionId"

export type Eff = { set: string; value: number } | { add: string; value: number };

export type Mood = "happy" | "serious" | "think" | "alert" | "neutral" | "proud";
export type Who = "akylai" | "aktan";

export type MsgPart = { key: string; hs?: string; opens?: string };
export type Beat = { id?: string } & (
  | { kind: "say"; who: Who; mood: Mood; key: string }
  | { kind: "msg"; chat: string; from: string; key?: string; forward?: string; report?: string; parts?: MsgPart[]; ev?: string; hs?: string; senderHs?: string; voice?: number; system?: boolean; me?: boolean; tid?: string; personal?: boolean; delay?: number; typing?: number; seen?: number; anx?: number; hist?: boolean; at?: string; img?: string; glitch?: number }
  | { kind: "task"; key: string; hints: [string, string, string]; until: Cond; focus: string[]; apps?: string[] }
  | { kind: "choice"; cid: string; key: string; options: { id: string; key: string; icon: string; effects: Eff[]; goto?: string; tone?: "safe" | "risky" | "neutral"; reply?: string; warm?: boolean; does?: string }[]; when?: Cond; pov?: boolean; chat?: string; tid?: string; ui?: "note" }
  | { kind: "pov"; key: string } // плашка «Сейчас ты — Нурс»: детективы уходят, подсказок нет
  | { kind: "rewind"; key: string } // перемотка: тот же чат, но с карточками тактик
  | { kind: "line"; key: string; silence?: number } // чёрный экран, одна строка, тишина
  | { kind: "lock"; at: string } // экран гаснет, телефон заблокирован, время на часах
  | { kind: "wait"; ms: number; until?: Cond } // ждём игрока (или таймаут — игра никогда не застревает)
  | { kind: "timurPhone"; key: string } // финал: 40 одинаковых чатов Тимура
  | { kind: "outcall"; to: string } // исходящий звонок: гудки, сброс
  | { kind: "writeNurs" } // финал: напиши Нурсу (текст нигде не хранится)
  | { kind: "names" } // финал: кому ты напишешь в 23:47 (имена нигде не хранятся)
  | { kind: "call"; cid: string; from: string; lines: string[]; options: { id: string; key: string; effects: Eff[]; reply?: string }[] }
  | { kind: "jump"; if?: Cond; goto: string }
  | { kind: "set"; effects: Eff[] }
  | { kind: "board"; flag: string; who: Who; key: string } // разбор: герой называет приём, карточка летит на доску
  | { kind: "scheme"; key: string } // глава 4: собрать схему
  | { kind: "final"; key: string } // 3 действия свободным текстом
  | { kind: "end" }
);

export type Chapter = { id: string; num: number; titleKey: string; goalKey: string; beats: Beat[] };
/** Свободное действие в телефоне: можно сделать в любой момент главы, даже «плохое». */
export type FreeDef = {
  id: string; ch: number[]; chat?: string; key?: string; requires?: string; toastKey?: string;
  effects: Eff[]; reactions?: { chat: string; from: string; key: string; system?: boolean }[];
  conseqKey: string; tone: "good" | "bad" | "neutral";
};
export type Story = { tactics?: Record<string, string>; free: FreeDef[]; conseq: Record<string, { key: string; tone: "good" | "bad" | "neutral" }>; chapters: Chapter[]; ranks: { id: string; key: string; minScore: number }[]; endings: { id: string; key: string; titleKey: string; tone: "safe" | "mixed" | "risky"; when: Cond }[] };

export type Delivered = { n: number; chat: string; from: string; key?: string; forward?: string; report?: string; parts?: MsgPart[]; ev?: string; hs?: string; senderHs?: string; voice?: number; system?: boolean; me?: boolean; tid?: string; personal?: boolean; warm?: boolean; delay?: number; typing?: number; seen?: number; anx?: number; hist?: boolean; at?: string; img?: string; glitch?: number };

export type StoryState = {
  ch: number; // индекс главы
  pc: number; // индекс бита
  vars: Record<string, number>;
  opened: string[];
  marked: string[]; // "ev#hs"
  links: [string, string][];
  chosen: string[]; // "cid:opt"
  msgs: Delivered[];
  board: string[]; // флаги, раскрытые в разборах
  free: { id: string; ch: number }[]; // свободные действия игрока
  hintLevel: number; // 0..3 для текущей задачи
  finalActions?: string[];
  hidden?: Record<string, number>; // чат → скрыть сообщения до n (удалил переписку); -1 — вышел из чата
  done: boolean;
  n: number;
};

export type StoryAction =
  | { type: "next" } // прочитал реплику / разбор
  | { type: "sync" }
  | { type: "free"; id: string } // свободное действие в телефоне // ничего не делает, только доводит состояние до ближайшего ожидания
  | { type: "open"; id: string }
  | { type: "mark"; hs: string }
  | { type: "link"; a: string; b: string }
  | { type: "choose"; option: string }
  | { type: "hint" }
  | { type: "scheme"; value: number }
  | { type: "final"; actions: string[] }
  | { type: "say"; chat: string; key: string } // мой ответ в чате (эхо выбора)
  | { type: "timeout" } // ожидание закончилось
  | { type: "unlock" }; // разблокировал телефон
