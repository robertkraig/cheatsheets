import { html, render } from "lit";
import "./cheat-sheet";
import "./quiz-app";
import "./style.css";

// "#cheatsheet" or "#cheatsheet/<section>" shows the sheet; anything else, the quiz.
function route() {
  const [page, slug = ""] = location.hash.slice(1).split("/");
  render(
    page === "cheatsheet"
      ? html`<cheat-sheet .slug=${slug}></cheat-sheet>`
      : html`<quiz-app></quiz-app>`,
    document.getElementById("app")!,
  );
}

window.addEventListener("hashchange", route);
route();
