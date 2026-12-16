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

const markdown = new MarkdownIt({ html: false, highlight });

// Shiki and markdown-it both escape their input, so their HTML is safe to insert.

export function Code({ source, language, className = "" }: {
  source: string;
  language: string;
  className?: string;
}) {
  return (
    <div
      className={`code ${className}`}
      dangerouslySetInnerHTML={{ __html: highlight(source, language) }}
    />
  );
}

export function Markdown({ source, id }: { source: string; id?: string }) {
  return <section id={id} dangerouslySetInnerHTML={{ __html: markdown.render(source) }} />;
}

/** Turns `backticked` text into code elements. */
export function Inline({ text }: { text: string }) {
  return text.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}
