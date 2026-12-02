import { grad } from "./ctx";
export function Avatar({ name, colors, small }: { name: string; colors: string; small?: boolean }) {
  const init = name.replace(/[^\p{L}\p{N}]/gu, " ").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const brand = /global|gyb/i.test(name);
  return <div className={`avatar${small ? " s" : ""}${brand ? " brand" : ""}`} style={{ background: grad(colors) }} aria-hidden>{init || "•"}</div>;
}
