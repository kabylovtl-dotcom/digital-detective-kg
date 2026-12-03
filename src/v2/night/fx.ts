// Ночные эффекты: зерно (один раз, без файлов) и учёт prefers-reduced-motion.

/** Пользователь просит меньше движения — тяжёлые анимации выключаются. */
export const reducedMotion = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Плитка шума 96×96 → data:URL в переменную --n-grain. Дёшево: генерится один раз. */
export function ensureGrain(): void {
  const root = document.documentElement;
  if (root.style.getPropertyValue("--n-grain")) return;
  try {
    const c = document.createElement("canvas"); c.width = c.height = 96;
    const g = c.getContext("2d"); if (!g) return;
    const img = g.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    root.style.setProperty("--n-grain", `url(${c.toDataURL("image/png")})`);
  } catch { /* без зерна тоже нормально */ }
}

/** Тепло 0..1 из числа доставленных сообщений Тимура (6 — максимум). */
export const warmthOf = (timurMsgs: number): number => Math.max(0, Math.min(1, timurMsgs / 6));
