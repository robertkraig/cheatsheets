import { LitElement, html, nothing, type PropertyValues } from "lit";
import { getCheatsheet, type Section } from "./api";
import { renderMarkdown } from "./highlight";

/** The full cheat sheet, scrolled to `slug` when one is given. */
export class CheatSheet extends LitElement {
  static properties = {
    slug: { attribute: false },
    sections: { state: true },
    error: { state: true },
  };

  declare slug: string;
  declare sections: Section[];
  declare error: string;

  constructor() {
    super();
    this.slug = "";
    this.sections = [];
    this.error = "";
    getCheatsheet().then(
      (sections) => { this.sections = sections; },
      () => { this.error = "Couldn't load the cheat sheet. Check that the server is running, then reload."; },
    );
  }

  // Light DOM, so the page stylesheet applies.
  protected createRenderRoot() {
    return this;
  }

  protected updated(changed: PropertyValues) {
    if (this.slug && (changed.has("slug") || changed.has("sections"))) {
      document.getElementById(this.slug)?.scrollIntoView();
    }
  }

  render() {
    return html`
      <header><a href="/">Quiz</a></header>
      <main class="help">
        ${this.error ? html`<p role="alert" class="bad-text">${this.error}</p>` : nothing}
        ${this.sections.map((s) => html`<section id=${s.slug}>${renderMarkdown(s.markdown)}</section>`)}
      </main>
    `;
  }
}

customElements.define("cheat-sheet", CheatSheet);
