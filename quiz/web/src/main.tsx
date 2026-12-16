import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { CheatSheet } from "./CheatSheet";
import { Quiz } from "./Quiz";
import "./style.css";

// The server returns index.html for every page path, so pages are added here.
const routes: Record<string, ReactNode> = {
  "/": <Quiz />,
  "/cheatsheet": <CheatSheet />,
};

const notFound = (
  <main>
    <h1>Page not found</h1>
    <a href="/">Go to the quiz</a>
  </main>
);

const path = location.pathname.replace(/\/+$/, "") || "/";
createRoot(document.getElementById("app")!).render(routes[path] ?? notFound);
