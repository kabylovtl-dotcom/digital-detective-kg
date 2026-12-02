import { t } from "../../i18n/i18n";
import { charAvatar, charName, grad, useGame } from "../ctx";
import { AppBar } from "../AppBar";
import type { Case, GameState } from "../../engine/types";

export function circleNodes(c: Case, s: GameState) {
  const base = [
    { id: "mama", v: "c_mama", label: t(charName(c, "mama")), col: charAvatar(c, "mama") },
    { id: "erlan", v: "c_erlan", label: t(charName(c, "erlan")), col: charAvatar(c, "erlan") },
    { id: "aiperi", v: "c_aiperi", label: t(charName(c, "aiperi")), col: charAvatar(c, "aiperi") },
    { id: "class", v: "c_class", label: t("circle.class"), col: "#FF512F,#DD2476" },
    { id: "teacher", v: "c_teacher", label: t(charName(c, "teacher")), col: charAvatar(c, "teacher") },
  ];
  if (s.vars.timur_started) base.push({ id: "timur", v: "c_timur", label: t(charName(c, "timur")), col: charAvatar(c, "timur") });
  if (s.vars.in_group) base.push({ id: "group", v: "c_group", label: t("circle.group"), col: "#232526,#414345" });
  return base;
}

export function CircleMap({ c, s, size = 340 }: { c: Case; s: GameState; size?: number }) {
  const nodes = circleNodes(c, s);
  const cx = size / 2, R = size * 0.36;
  return (
    <svg className="circle-svg" viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img" aria-label={t("circle.title")}>
      {nodes.map((n, i) => {
        const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + R * Math.cos(a), y = cx + R * Math.sin(a);
        const v = (s.vars[n.v] ?? 0) / 10;
        const stranger = n.id === "timur" || n.id === "group";
        return <g key={n.id}>
          <line x1={cx} y1={cx} x2={x} y2={y} stroke={stranger ? "var(--danger)" : "var(--safe)"} strokeWidth={1 + v * 7} opacity={0.15 + v * 0.85} strokeLinecap="round" strokeDasharray={stranger ? "6 6" : undefined} />
          <g className="node" opacity={0.45 + v * 0.55}>
            <circle cx={x} cy={y} r={size * 0.07} fill={n.col.split(",")[0]} />
            <text x={x} y={y + size * 0.07 + size * 0.045} textAnchor="middle" fill="var(--text)" fontSize={Math.max(9, size * 0.038)}>{n.label}</text>
          </g>
        </g>;
      })}
      <circle cx={cx} cy={cx} r={size * 0.09} fill="var(--accent)" />
      <text x={cx} y={cx + 5} textAnchor="middle" fill="#fff" fontWeight={700} fontSize={14}>{t("circle.me")}</text>
    </svg>
  );
}

export function Circle() {
  const { c, s } = useGame();
  return (
    <div className="app root">
      <AppBar root title={t("circle.title")} />
      <p className="muted" style={{ margin: "0 16px" }}>{t("circle.hint")}</p>
      <div className="scroll" style={{ display: "grid", placeItems: "center", padding: 16, background: grad("#141A2E,#0B0E1A") }}>
        <CircleMap c={c} s={s} />
      </div>
    </div>
  );
}
