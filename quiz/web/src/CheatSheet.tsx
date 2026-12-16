import { useEffect, useState } from "react";
import { getCheatsheet, type Section } from "./api";
import { Markdown } from "./highlight";

/** The full cheat sheet, scrolled to the section named in the URL's #hash. */
export function CheatSheet() {
  const [sections, setSections] = useState<Section[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getCheatsheet().then(setSections, () => setFailed(true));
  }, []);

  // The browser can't do the first jump itself: the sections load after the page.
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [sections]);

  return (
    <>
      <header><a href="/">Quiz</a></header>
      <main className="help">
        {failed && (
          <p role="alert" className="bad-text">
            Couldn't load the cheat sheet. Check that the server is running, then reload.
          </p>
        )}
        {sections.map((s) => <Markdown key={s.slug} id={s.slug} source={s.markdown} />)}
      </main>
    </>
  );
}
