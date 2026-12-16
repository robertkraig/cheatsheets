"""Splits a markdown cheat sheet into sections. Rendering is the web app's job."""

import re
from dataclasses import dataclass
from pathlib import Path

HEADING = re.compile(r"(#{1,6})\s+(.+?)\s*$")


def slugify(title: str) -> str:
    return re.sub(r"[^a-z0-9_]+", "-", title.lower()).strip("-")


@dataclass
class Section:
    """A heading and the markdown below it, up to the next heading of any level."""

    slug: str
    title: str
    level: int
    markdown: str


class Cheatsheet:
    def __init__(self, path: Path):
        self.sections: list[Section] = []
        slugs: set[str] = set()
        in_code = False
        for line in path.read_text(encoding="utf-8").splitlines(keepends=True):
            if line.lstrip().startswith("```"):
                in_code = not in_code
            # "# comments" inside code blocks are not headings.
            heading = None if in_code else HEADING.match(line)
            if heading:
                title = heading[2]
                base = slug = slugify(title)
                n = 2
                while slug in slugs:
                    slug, n = f"{base}-{n}", n + 1
                slugs.add(slug)
                self.sections.append(Section(slug, title, len(heading[1]), ""))
            if self.sections:
                self.sections[-1].markdown += line

    def find(self, title: str) -> Section:
        """Look a section up by its exact heading text."""
        found = [s for s in self.sections if s.title == title]
        if len(found) != 1:
            problem = "is ambiguous" if found else "does not exist"
            raise ValueError(f"cheat sheet heading {title!r} {problem}")
        return found[0]
