import { useState } from "react";
import { getCheatsheet, type HelpLink, type Section } from "./api";
import { ErrorMessage } from "./ErrorMessage";
import { Markdown } from "./highlight";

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
export function HelpPanel({ links }: { links: HelpLink[] }) {
  const [open, setOpen] = useState<{ slug: string; markdown: string } | null>(null);
  const [error, setError] = useState<Error | null>(null);

  async function toggle(slug: string) {
    setError(null);
    if (open?.slug === slug) {
      setOpen(null);
      return;
    }
    try {
      setOpen({ slug, markdown: withSubsections(await getCheatsheet(), slug) });
    } catch (e) {
      setError(e as Error);
    }
  }

  return (
    <div className="help-panel">
      <div className="help-links">
        <span>Need a hint? Show the cheat sheet section:</span>
        {links.map(({ slug, title }) => (
          <button
            key={slug}
            type="button"
            className="disclosure"
            aria-expanded={open?.slug === slug}
            onClick={() => toggle(slug)}
          >
            <span className="arrow" aria-hidden="true" />
            {title.replaceAll("`", "")}
          </button>
        ))}
      </div>
      <ErrorMessage error={error} />
      {open && (
        <article className="help">
          <Markdown source={open.markdown} />
          <a href={`/cheatsheet#${open.slug}`} target="_blank">Open in the full cheat sheet</a>
        </article>
      )}
    </div>
  );
}
