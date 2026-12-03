import { routePath } from "./nav";
import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/ios.css";
import "./styles/ios-light.css";

const routes: Record<string, React.LazyExoticComponent<() => JSX.Element>> = {
  "/": lazy(() => import("./v2/Title")),
  "/intro": lazy(() => import("./v2/Intro")),
  "/prologue": lazy(() => import("./v2/Prologue")),
  "/game": lazy(() => import("./v2/hq/Game")),
  "/v1": lazy(() => import("./routes/Home")),
  "/join": lazy(() => import("./routes/Join")),
  "/play": lazy(() => import("./routes/Play")),
  "/test": lazy(() => import("./routes/Test")),
  "/host": lazy(() => import("./routes/Host")),
  "/monitor": lazy(() => import("./routes/Monitor")),
  "/debrief": lazy(() => import("./routes/Debrief")),
  "/guide": lazy(() => import("./routes/Guide")),
};

function Router() {
  const [path, setPath] = useState(routePath());
  useEffect(() => { const f = () => setPath(routePath()); addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  const Page = routes[path] ?? routes["/"];
  return <Suspense fallback={null}><Page /></Suspense>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><Router /></StrictMode>);
if ("serviceWorker" in navigator && import.meta.env.PROD) addEventListener("load", () => navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js"));
