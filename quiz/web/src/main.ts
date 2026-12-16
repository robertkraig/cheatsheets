import { html, render, type TemplateResult } from "lit";
import "./cheat-sheet";
import "./quiz-app";
import "./style.css";

// The server returns index.html for every page path, so pages are added here.
const routes: Record<string, () => TemplateResult> = {
  "/": () => html`<quiz-app></quiz-app>`,
  "/cheatsheet": () => html`<cheat-sheet .slug=${location.hash.slice(1)}></cheat-sheet>`,
};

const notFound = () => html`<main><h1>Page not found</h1><a href="/">Go to the quiz</a></main>`;

const path = location.pathname.replace(/\/+$/, "") || "/";
render((routes[path] ?? notFound)(), document.getElementById("app")!);
