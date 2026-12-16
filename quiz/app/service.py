"""Quiz logic: picking questions, grading answers and serving the cheat sheet."""

import random
from pathlib import Path

from .cheatsheet import Cheatsheet
from .questions import Question, correct_ids, load_questions, shuffled_choices
from .schemas import Answer, HelpLink, PublicQuestion, Result, Section, Topic


class NotFoundError(Exception):
    """The requested topic or question does not exist."""


class QuizService:
    def __init__(self, sheet_path: Path, questions_path: Path):
        self.sheet = Cheatsheet(sheet_path)
        self.questions = load_questions(questions_path, self.sheet)

    def topics(self) -> list[Topic]:
        counts: dict[str, int] = {}
        for q in self.questions.values():
            counts[q.topic] = counts.get(q.topic, 0) + 1
        return [Topic(name=name, count=count) for name, count in counts.items()]

    def pick_questions(self, count: int, topic: str | None = None) -> list[PublicQuestion]:
        """Random questions with shuffled choices, without revealing the answers."""
        pool = [q for q in self.questions.values() if topic is None or q.topic == topic]
        if not pool:
            raise NotFoundError("No questions for that topic")
        return [self._public(q) for q in random.sample(pool, min(count, len(pool)))]

    def grade(self, answer: Answer) -> Result:
        """Score one question. Both languages must be right to earn the point."""
        question = self.questions.get(answer.question_id)
        if question is None:
            raise NotFoundError("Unknown question")
        correct = correct_ids(question)
        both = answer.typescript == correct.typescript and answer.python == correct.python
        return Result(point=int(both), correct=correct, explanation=question.explanation)

    def cheatsheet(self) -> list[Section]:
        return self.sheet.sections

    def _public(self, q: Question) -> PublicQuestion:
        return PublicQuestion(
            id=q.id,
            topic=q.topic,
            subject=q.subject,
            prompt=q.prompt,
            typescript=shuffled_choices(q, "typescript"),
            python=shuffled_choices(q, "python"),
            help=[HelpLink(slug=s.slug, title=s.title) for s in map(self.sheet.find, q.help)],
        )


QUIZ_DIR = Path(__file__).resolve().parent.parent

# Loaded once at startup, so a mistake in the questions stops the server right away.
quiz = QuizService(
    sheet_path=QUIZ_DIR.parent / "JavaScriptToPythonDev.md",
    questions_path=QUIZ_DIR / "data" / "questions.yaml",
)
