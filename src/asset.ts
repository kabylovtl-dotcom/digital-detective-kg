/** Путь к файлу из public/ с учётом базового адреса сайта (GitHub Pages кладёт сайт в подпапку). */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, "");
