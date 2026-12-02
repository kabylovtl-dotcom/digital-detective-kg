const BASE = import.meta.env.BASE_URL;
/** Текущий маршрут без базового адреса: "/game", "/". */
export const routePath = () => "/" + location.pathname.slice(BASE.length).replace(/\/$/, "");
export function navigate(path: string) { history.pushState(null, "", BASE + path.replace(/^\//, "")); dispatchEvent(new PopStateEvent("popstate")); }
