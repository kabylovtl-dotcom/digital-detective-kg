// Определение устройства по размеру экрана и платформе (модель по IP узнать нельзя — только так).
export type Device = { os: "ios" | "android" | "other"; w: number; h: number; model: string; notch: "island" | "notch" | "punch" | "none" };

const IPHONES: [number, number, string, Device["notch"]][] = [
  [375, 667, "iPhone SE / 8", "none"], [375, 812, "iPhone X / 11 Pro / 12–13 mini", "notch"],
  [390, 844, "iPhone 12 / 13 / 14", "notch"], [393, 852, "iPhone 14 Pro / 15 / 15 Pro / 16", "island"],
  [402, 874, "iPhone 16 Pro", "island"], [414, 896, "iPhone XR / 11", "notch"], [428, 926, "iPhone 12–13 Pro Max / 14 Plus", "notch"],
  [430, 932, "iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus", "island"], [440, 956, "iPhone 16 Pro Max", "island"],
];

export function detectDevice(): Device {
  const ua = navigator.userAgent;
  const os: Device["os"] = /iPhone|iPad|iPod/i.test(ua) ? "ios" : /Android/i.test(ua) ? "android" : "other";
  const sw = Math.min(screen.width, screen.height), sh = Math.max(screen.width, screen.height);
  if (os === "ios") {
    const m = IPHONES.find(([w, h]) => w === sw && h === sh);
    return { os, w: innerWidth, h: innerHeight, model: m?.[2] ?? `iPhone ${sw}×${sh}`, notch: m?.[3] ?? "island" };
  }
  if (os === "android") return { os, w: innerWidth, h: innerHeight, model: `Android ${sw}×${sh}`, notch: "punch" };
  return { os, w: innerWidth, h: innerHeight, model: "desktop", notch: "island" };
}
