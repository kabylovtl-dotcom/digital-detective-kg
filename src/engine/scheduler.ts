/** Пауза «печатает…»: ≈35 мс на символ, от 0,8 до 4 с (SPEC §5.1). */
export function typingDelay(text: string, override?: number): number {
  if (override !== undefined) return override;
  return Math.min(4000, Math.max(800, text.length * 35));
}
