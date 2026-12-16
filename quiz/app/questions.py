"""Question models, plus loading and validation of the YAML bank."""

import hashlib
import random
from pathlib import Path

import yaml
from pydantic import BaseModel, ConfigDict, Field, model_validator

from .cheatsheet import Cheatsheet
from .schemas import Choice, ChoiceIds


class Half(BaseModel):
    """One language's side of a question."""

    model_config = ConfigDict(extra="forbid")
    answer: str
    wrong: list[str] = Field(min_length=2)

    @model_validator(mode="after")
    def normalize(self) -> "Half":
        self.answer = self.answer.strip()
        self.wrong = [w.strip() for w in self.wrong]
        if len({self.answer, *self.wrong}) != len(self.wrong) + 1:
            raise ValueError("choices must all be different")
        return self


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    topic: str
    subject: str
    prompt: str
    typescript: Half
    python: Half
    explanation: str
    help: list[str] = Field(min_length=1)


def choice_id(question_id: str, language: str, code: str) -> str:
    """Stable ID that says nothing about whether the choice is correct."""
    return hashlib.sha256(f"{question_id}|{language}|{code}".encode()).hexdigest()[:12]


def correct_ids(question: Question) -> ChoiceIds:
    return ChoiceIds(
        typescript=choice_id(question.id, "typescript", question.typescript.answer),
        python=choice_id(question.id, "python", question.python.answer),
    )


def shuffled_choices(question: Question, language: str) -> list[Choice]:
    half: Half = getattr(question, language)
    codes = [half.answer, *half.wrong]
    random.shuffle(codes)
    return [Choice(id=choice_id(question.id, language, c), code=c) for c in codes]


def load_questions(path: Path, sheet: Cheatsheet) -> dict[str, Question]:
    bank: dict[str, Question] = {}
    for raw in yaml.safe_load(path.read_text(encoding="utf-8")):
        question = Question.model_validate(raw)
        if question.id in bank:
            raise ValueError(f"duplicate question id {question.id!r}")
        for title in question.help:
            try:
                sheet.find(title)
            except ValueError as e:
                raise ValueError(f"question {question.id!r}: {e}") from e
        bank[question.id] = question
    return bank
