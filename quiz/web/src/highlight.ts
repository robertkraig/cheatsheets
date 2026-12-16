import { html } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import MarkdownIt from "markdown-it";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import python from "shiki/langs/python.mjs";
import typescript from "shiki/langs/typescript.mjs";
import dark from "shiki/themes/dark-plus.mjs";
import light from "shiki/themes/light-plus.mjs";

// VS Code's grammars and default themes. The sheet's JS blocks use the TypeScript grammar.
const shiki = createHighlighterCoreSync({
  engine: createJavaScriptRegexEngine(),
  langs: [bash, python, typescript],
  themes: [dark, light],
  langAlias: { js: "typescript", javascript: "typescript" },
});
const LANGUAGES = new Set(["bash", "python", "typescript", "js", "javascript"]);

const highlight = (source: string, lang: string) =>
  shiki.codeToHtml(source.trimEnd(), {
    lang: LANGUAGES.has(lang) ? lang : "text",
    themes: { light: "light-plus", dark: "dark-plus" },
    defaultColor: "light-dark()",
  });

/** A highlighted <pre>. Shiki escapes the source, so its output is safe to insert. */
export const code = (source: string, language: string) => unsafeHTML(highlight(source, language));

/** Turns `backticked` text into code elements. */
export const inline = (text: string) =>
  text.split("`").map((part, i) => (i % 2 ? html`<code>${part}</code>` : part));

const markdown = new MarkdownIt({ html: false, highlight });

export const renderMarkdown = (source: string) => unsafeHTML(markdown.render(source));
