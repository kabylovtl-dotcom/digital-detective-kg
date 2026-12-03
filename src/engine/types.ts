// Типы сценария (SPEC §6.2) + небольшие расширения, помеченные EXT.

export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { var: string; gte?: number; lte?: number }
  | { opened: string }
  | { flag: string }
  | { decision: string }
  | { time: string };

export type Effect =
  | { set: string; value: number }
  | { add: string; value: number }
  | { unlock: string }
  | { goto: string }
  | { ending: string }
  | { notify: { from: string; textKey: string } };

export type Character = {
  id: string;
  nameKey: string;
  avatar: string; // цвет-градиент "#a,#b"
  kind: "family" | "friend" | "teacher" | "stranger" | "bot" | "me" | "system";
};

/** EXT: блок содержимого улики (сайт, профиль). hs — id «горячей точки». */
export type Block = {
  kind: "url" | "logo" | "h" | "p" | "warn" | "field" | "button" | "footer" | "stat" | "comment" | "img" | "result";
  textKey: string;
  hs?: string;
  action?: string; // id действия (EXT Action)
  opens?: string; // id улики
};

export type Evidence = {
  id: string;
  app: "soz" | "lenta" | "browser" | "search" | "contacts";
  titleKey: string;
  contentRef: string;
  unlock?: Condition;
  flags?: string[];
  blocks?: Block[]; // EXT
  url?: string; // EXT: текст адреса (никогда не href)
};

export type RedFlag = {
  id: string;
  evidenceId: string;
  hotspot: string;
  category:
    | "source" | "url" | "pressure" | "data" | "fake_social_proof"
    | "isolation" | "belonging" | "us_vs_them" | "secrecy" | "injustice" | "escalation";
  explainKey: string;
  titleKey: string; // EXT
};

/** EXT: часть сообщения — можно отметить отдельно. */
export type MsgPart = { textKey: string; hs?: string; opens?: string };

export type MessageDef = {
  from: string;
  chat: string;
  textKey?: string;
  parts?: MsgPart[];
  ev?: string; // EXT: к какой улике относится сообщение
  hs?: string; // EXT: hotspot всего сообщения
  senderHs?: string; // EXT: hotspot отправителя
  forward?: string; // EXT: id действия «Переслать»
  report?: string; // EXT: id действия «Пожаловаться»
  delayMs?: number;
  system?: boolean;
  voice?: number; // EXT: голосовое, секунды (текст = расшифровка)
};

export type Choice = { id: string; textKey: string; effects: Effect[]; next?: string; silent?: boolean };

export type StoryNode = {
  id: string;
  at?: string;
  after?: Condition;
  chat?: string; // EXT: чат, где показываются choices
  act?: number; // EXT: номер акта для мониторинга
  messages?: MessageDef[];
  choices?: Choice[];
  effects?: Effect[];
};

export type Trigger = { id: string; when: Condition; do: Effect[]; once?: boolean };
export type Ending = { id: string; when: Condition; priority: number; textKey: string; tone: "safe" | "mixed" | "risky"; titleKey: string; epilogueKey: string };

/** EXT: действие игрока, доступное в чате (подсказки-ответы) или из меню. */
export type Action = {
  id: string;
  chat?: string;
  textKey: string;
  available?: Condition;
  hidden?: boolean; // не показывать как кнопку-ответ (вызывается из меню/сайта)
  once?: boolean; // по умолчанию true
  effects: Effect[];
  toastKey?: string;
};

export type Chat = { id: string; titleKey: string; avatar: string; group?: boolean; hidden?: Condition };

export type SearchEntry = { id: string; keywords: string[]; results: { evidence: string; ad?: boolean }[]; emptyKey?: string };
export type CaseLink = { a: string; b: string; explainKey: string; setVar?: string };
export type Profile = { evidence: string; handle: string; avatar: string; postsKey?: string };
export type FeedPost = { id: string; author: string; textKey: string; opens?: string; avatar: string };

export type Case = {
  id: string;
  startNode: string;
  clock: { start: string; end: string; secondsPerGameMinute: number; finalAt: string };
  initialVars: Record<string, number>;
  characters: Character[];
  chats: Chat[];
  evidence: Evidence[];
  flags: RedFlag[];
  nodes: StoryNode[];
  triggers: Trigger[];
  actions: Action[];
  endings: Ending[];
  search: SearchEntry[];
  searchSuggestKeys: string[];
  links: CaseLink[];
  feed: FeedPost[];
  hints: Record<string, string>; // hintId → textKey
  injects: string[]; // ids узлов-вбросов
  objectives: Objective[]; // EXT: цели + фокус внимания
};

/** EXT: цель в Dynamic Island. focus — цепочка data-focus id, по которым ведём взгляд. */
export type Objective = { id: string; textKey: string; when: Condition; done: Condition; focus: string[] };

export type Msg = MessageDef & { seq: number; t: number; nodeId?: string; me?: boolean; readAt?: number; img?: string };

export type GameState = {
  caseId: string;
  elapsed: number; // реальные секунды игрового времени
  vars: Record<string, number>;
  opened: string[];
  unlocked: string[];
  marked: string[]; // "evidenceId#hs"
  links: [string, string][];
  decisions: { nodeId: string; choiceId: string; at: number }[];
  fired: string[];
  firedTriggers: string[];
  usedActions: string[];
  messages: Msg[];
  pending: Record<string, string>; // chat → nodeId
  praised: string[];
  seq: number;
  lastActionAt: number;
  finalActions?: string[];
  ending?: string;
  forcedEnding?: string;
  finished: boolean;
};

export type GameAction =
  | { type: "tick"; dt: number }
  | { type: "open"; id: string }
  | { type: "mark"; hotspot: string }
  | { type: "link"; a: string; b: string }
  | { type: "choose"; nodeId: string; choiceId: string }
  | { type: "act"; id: string }
  | { type: "inject"; id: string }
  | { type: "hint"; id: string }
  | { type: "idle" }
  | { type: "finish"; actions?: string[] };

export type GameEvent = { t: number; type: string; payload?: Record<string, unknown> };
