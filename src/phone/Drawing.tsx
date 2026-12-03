/** Рисунок Нурса: фото тетрадного листа — мальчик на вершине горы под звёздами, внизу юрта. Чистый SVG, без файлов. */
export function Drawing() {
  const grid = Array.from({ length: 16 }, (_, i) => i * 14);
  const stars: [number, number, number][] = [[40, 34, 3], [78, 22, 2], [120, 40, 3.5], [168, 26, 2.5], [196, 52, 2], [58, 62, 2], [150, 70, 2], [210, 18, 3]];
  const star = (x: number, y: number, r: number) => `M${x - r} ${y}L${x + r} ${y}M${x} ${y - r}L${x} ${y + r}M${x - r * .7} ${y - r * .7}L${x + r * .7} ${y + r * .7}M${x + r * .7} ${y - r * .7}L${x - r * .7} ${y + r * .7}`;
  return (
    <svg className="n-drawing" viewBox="0 0 224 200" role="img" aria-hidden>
      <defs>
        <linearGradient id="dpaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9e6dc" /><stop offset="1" stopColor="#cfcabb" /></linearGradient>
        <radialGradient id="dlamp" cx=".7" cy=".2" r=".9"><stop offset="0" stopColor="#fff3d6" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity=".25" /></radialGradient>
      </defs>
      <rect width="224" height="200" fill="url(#dpaper)" />
      <g stroke="#9fb3cf" strokeWidth=".5" opacity=".55">{grid.map((v) => <path key={`h${v}`} d={`M0 ${v}H224`} />)}{grid.map((v) => <path key={`v${v}`} d={`M${v} 0V200`} />)}</g>
      <path d="M180 0V200" stroke="#d98a8a" strokeWidth=".8" opacity=".6" />
      <g fill="none" stroke="#3b3a40" strokeLinecap="round" strokeLinejoin="round" opacity=".82">
        <path d={stars.map(([x, y, r]) => star(x, y, r)).join("")} strokeWidth=".9" />
        <path d="M168 30a10 10 0 1 0 8 15a8 8 0 1 1-8-15z" strokeWidth="1" />
        <path d="M4 168L46 118L64 132L104 76L128 98L146 84L196 150L220 168" strokeWidth="1.6" />
        <path d="M6 170L47 121L65 135L105 79L129 101" strokeWidth=".6" opacity=".6" />
        <path d="M92 94L104 76L114 88L106 86L100 92Z" strokeWidth=".8" />
        <path d="M104 74V62M104 64L99 70M104 64L109 69M104 74L100 80M104 74L108 80" strokeWidth="1.2" />
        <circle cx="104" cy="58" r="3.6" strokeWidth="1.2" />
        <path d="M30 186H190" strokeWidth=".8" opacity=".6" />
        <path d="M88 186V174Q104 162 120 174V186" strokeWidth="1.3" />
        <path d="M86 175Q104 158 122 175" strokeWidth="1.3" />
        <path d="M101 186V178H107V186" strokeWidth="1" />
        <path d="M120 172q3-6 0-12" strokeWidth=".7" opacity=".6" />
      </g>
      <rect width="224" height="200" fill="url(#dlamp)" />
    </svg>
  );
}
