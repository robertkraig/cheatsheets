import { LitElement, html, nothing, type PropertyValues } from "lit";
import { getCheatsheet, type HelpLink, type Section } from "./api";
import { renderMarkdown } from "./highlight";

/** A section's markdown including its subsections. */
function withSubsections(sections: Section[], slug: string): string {
  const start = sections.findIndex((s) => s.slug === slug);
  const after = sections.slice(start + 1);
  const length = after.findIndex((s) => s.level <= sections[start].level);
  return [sections[start], ...(length < 0 ? after : after.slice(0, length))]
    .map((s) => s.markdown)
    .join("");
}

/** Lists a question's cheat sheet sections and shows the selected one. */
export class HelpPanel extends LitElement {
  static properties = {
    links: { attribute: false },
    open: { state: true },
    markdown: { state: true },
    error: { state: true },
  };

  declare links: HelpLink[];
  declare open: string;
  declare markdown: string;
  declare error: string;

  constructor() {
    super();
    this.links = [];
    this.open = "";
    this.markdown = "";
    this.error = "";
  }

  // Light DOM, so the page stylesheet applies.
  protected createRenderRoot() {
    return this;
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("links")) {
      this.open = "";
      this.error = "";
    }
  }

  private async toggle(link: HelpLink) {
    this.error = "";
    if (this.open === link.slug) {
      this.open = "";
      return;
    }
    const links = this.links;
    try {
      const sections = await getCheatsheet();
      if (links !== this.links) return;
      this.markdown = withSubsections(sections, link.slug);
      this.open = link.slug;
    } catch {
      this.error = "Couldn't load that section. Is the server running?";
    }
  }

  render() {
    return html`
      <div class="help-links">
        <span>Need a hint? Show the cheat sheet section:</span>
        ${this.links.map(
          (link) => html`<button
            type="button"
            class="disclosure"
            aria-expanded=${this.open === link.slug}
            @click=${() => this.toggle(link)}
          ><span class="arrow" aria-hidden="true"></span>${link.title.replaceAll("`", "")}</button>`,
        )}
      </div>
      ${this.error ? html`<p role="alert" class="bad-text">${this.error}</p>` : nothing}
      ${this.open
        ? html`<article class="help">
            ${renderMarkdown(this.markdown)}
            <a href="/cheatsheet#${this.open}" target="_blank">Open in the full cheat sheet</a>
          </article>`
        : nothing}
    `;
  }
}

customElements.define("help-panel", HelpPanel);
