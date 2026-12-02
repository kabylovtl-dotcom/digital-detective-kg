// Своя маленькая коллекция inline-SVG иконок в стиле iOS (без пакетов).
type P = { size?: number; color?: string };
const S = ({ size = 24, children, vb = "0 0 24 24" }: { size?: number; children: React.ReactNode; vb?: string }) =>
  <svg width={size} height={size} viewBox={vb} aria-hidden fill="none">{children}</svg>;

export const Signal = ({ color = "currentColor" }: P) => <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden>{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 5} y={9 - i * 3} width="3" height={3 + i * 3} rx="1" fill={color} />)}</svg>;
export const Wifi = ({ color = "currentColor" }: P) => <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0L8 11.5ZM3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.3 1.3a4.7 4.7 0 0 0-6.6 0L3.4 6.8ZM1.1 4.5a9.8 9.8 0 0 1 13.8 0l-1.2 1.2a8.1 8.1 0 0 0-11.4 0L1.1 4.5Z" fill={color} /></svg>;
export const Battery = ({ level, low }: { level: number; low: boolean }) => (
  <svg width="27" height="13" viewBox="0 0 27 13" aria-hidden>
    <rect x=".5" y=".5" width="23" height="12" rx="3.5" stroke="currentColor" opacity=".4" />
    <rect x="2" y="2" width={Math.max(1.5, 20 * level / 100)} height="9" rx="2" fill={low ? "#FF453A" : "currentColor"} />
    <path d="M25 4.5v4a2 2 0 0 0 0-4Z" fill="currentColor" opacity=".4" />
  </svg>
);
export const Chevron = ({ size = 22, color = "#0A84FF" }: P) => <S size={size}><path d="M15 4 7 12l8 8" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></S>;
export const Lock = ({ size = 16 }: P) => <S size={size}><rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" /><path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" strokeWidth="2" /></S>;
export const Mic = ({ size = 22 }: P) => <S size={size}><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M6 11a6 6 0 0 0 12 0M12 17v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></S>;
export const Plus = ({ size = 22 }: P) => <S size={size}><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".18" /><path d="M12 7v10M7 12h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></S>;
export const Send = ({ size = 30 }: P) => <S size={size}><circle cx="12" cy="12" r="11" fill="#0A84FF" /><path d="M12 17V7M7.5 11.5 12 7l4.5 4.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></S>;
export const Play = ({ size = 26 }: P) => <S size={size}><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" /></S>;
export const Pause = ({ size = 26 }: P) => <S size={size}><rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" /><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" /></S>;
export const Phone = ({ size = 30, down }: P & { down?: boolean }) => <S size={size}><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8Z" fill="#fff" transform={down ? "rotate(135 12 12)" : undefined} /></S>;
export const Search = ({ size = 16 }: P) => <S size={size}><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2.2" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></S>;
export const Warn = ({ size = 14 }: P) => <S size={size}><path d="M12 3 2 21h20L12 3Z" fill="#FF9F0A" /><path d="M12 10v5M12 17.5v.5" stroke="#000" strokeWidth="2" strokeLinecap="round" /></S>;
export const Share = ({ size = 22 }: P) => <S size={size}><path d="M12 3v12M8 7l4-4 4 4M5 11v9h14v-9" stroke="#0A84FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></S>;
export const Tabs = ({ size = 22 }: P) => <S size={size}><rect x="4" y="7" width="12" height="13" rx="2.5" stroke="#0A84FF" strokeWidth="1.8" /><path d="M8 4h9.5A2.5 2.5 0 0 1 20 6.5V16" stroke="#0A84FF" strokeWidth="1.8" /></S>;
export const Book = ({ size = 22 }: P) => <S size={size}><path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5Zm0 0v14" stroke="#0A84FF" strokeWidth="1.8" strokeLinejoin="round" /></S>;
export const Back = ({ size = 22, dim }: P & { dim?: boolean }) => <S size={size}><path d="M15 4 7 12l8 8" stroke="#0A84FF" opacity={dim ? .35 : 1} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></S>;
export const Fwd = ({ size = 22 }: P) => <S size={size}><path d="m9 4 8 8-8 8" stroke="#0A84FF" opacity=".35" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></S>;
export const Flash = () => <S size={22}><path d="M9 3h6l-1 6h3l-7 12 1-8H8l1-10Z" fill="#fff" /></S>;
export const Cam = () => <S size={22}><rect x="3" y="7" width="18" height="13" rx="3" stroke="#fff" strokeWidth="1.8" /><circle cx="12" cy="13.5" r="3.5" stroke="#fff" strokeWidth="1.8" /><path d="M9 7l1.5-3h3L15 7" stroke="#fff" strokeWidth="1.8" /></S>;

/** Глифы приложений на домашнем экране. */
export const AppGlyph = ({ app }: { app: string }) => {
  const w = "#fff";
  switch (app) {
    case "soz": return <S size={34}><path d="M12 3.5c5 0 9 3.4 9 7.6s-4 7.6-9 7.6c-1 0-2-.1-2.9-.4L5 20l1-3.6c-1.9-1.4-3-3.2-3-5.3 0-4.2 4-7.6 9-7.6Z" fill={w} /></S>;
    case "lenta": return <S size={34}><rect x="4" y="4" width="16" height="16" rx="5" stroke={w} strokeWidth="2" /><circle cx="12" cy="12" r="3.6" stroke={w} strokeWidth="2" /><circle cx="16.8" cy="7.2" r="1.2" fill={w} /></S>;
    case "browser": return <S size={34}><circle cx="12" cy="12" r="8.5" stroke={w} strokeWidth="1.6" /><path d="m15.5 8.5-2.3 4.7-4.7 2.3 2.3-4.7 4.7-2.3Z" fill={w} /><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2" stroke={w} strokeWidth="1.4" /></S>;
    case "search": return <S size={34}><circle cx="10.5" cy="10.5" r="6" stroke={w} strokeWidth="2.6" /><path d="m15 15 5 5" stroke={w} strokeWidth="2.8" strokeLinecap="round" /></S>;
    case "contacts": return <S size={34}><circle cx="12" cy="9" r="3.8" fill={w} /><path d="M4.5 19.5c1-3.5 4-5 7.5-5s6.5 1.5 7.5 5" fill={w} /></S>;
    case "notes": return <S size={34}><rect x="5" y="3.5" width="14" height="17" rx="2.5" fill={w} /><path d="M8 8h8M8 11.5h8M8 15h5" stroke="#F7A11B" strokeWidth="1.6" strokeLinecap="round" /></S>;
    case "circle": return <S size={34}><circle cx="12" cy="12" r="2.6" fill={w} />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={12 + 7.5 * Math.cos((a * Math.PI) / 180)} cy={12 + 7.5 * Math.sin((a * Math.PI) / 180)} r="1.8" fill={w} />)}</S>;
    case "settings": return <S size={34}><circle cx="12" cy="12" r="3" stroke={w} strokeWidth="2" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="11" y="2.5" width="2" height="4" rx="1" fill={w} transform={`rotate(${a} 12 12)`} />)}<circle cx="12" cy="12" r="6.5" stroke={w} strokeWidth="1.8" /></S>;
    case "phone": return <Phone size={30} />;
    default: return null;
  }
};
