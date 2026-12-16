"""Models for everything the API accepts and returns. Keep in step with the Zod schemas in web/src/api.ts."""

from pydantic import BaseModel


class Topic(BaseModel):
    name: str
    count: int


class Choice(BaseModel):
    id: str
    code: str


class HelpLink(BaseModel):
    slug: str
    title: str


class Section(HelpLink):
    """A heading and the markdown below it, up to the next heading of any level."""

    level: int
    markdown: str


class PublicQuestion(BaseModel):
    """A question as the browser sees it, without saying which choices are right."""

    id: str
    topic: str
    subject: str
    prompt: str
    typescript: list[Choice]
    python: list[Choice]
    help: list[HelpLink]


class ChoiceIds(BaseModel):
    """One choice ID per language."""

    typescript: str
    python: str


class Answer(ChoiceIds):
    question_id: str


class Result(BaseModel):
    point: int
    correct: ChoiceIds
    explanation: str
