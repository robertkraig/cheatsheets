import random
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .cheatsheet import Cheatsheet, Section
from .questions import answer_id, load_questions, shuffled_choices

QUIZ_DIR = Path(__file__).resolve().parent.parent
SHEET = Cheatsheet(QUIZ_DIR.parent / "JavaScriptToPythonDev.md")
QUESTIONS = load_questions(QUIZ_DIR / "data" / "questions.yaml", SHEET)

app = FastAPI(title="Cheat Sheet Quiz")


class Answer(BaseModel):
    question_id: str
    typescript: str
    python: str


@app.get("/api/topics")
def topics() -> list[dict]:
    counts: dict[str, int] = {}
    for q in QUESTIONS.values():
        counts[q.topic] = counts.get(q.topic, 0) + 1
    return [{"name": name, "count": count} for name, count in counts.items()]


@app.get("/api/questions")
def questions(
    count: int = Query(10, ge=1, le=500), topic: str | None = None
) -> list[dict]:
    pool = [q for q in QUESTIONS.values() if topic is None or q.topic == topic]
    if not pool:
        raise HTTPException(404, "No questions for that topic")
    return [
        {
            "id": q.id,
            "topic": q.topic,
            "prompt": q.prompt,
            "typescript": shuffled_choices(q, "typescript"),
            "python": shuffled_choices(q, "python"),
            "help": [{"slug": s.slug, "title": s.title} for s in map(SHEET.find, q.help)],
        }
        for q in random.sample(pool, min(count, len(pool)))
    ]


@app.post("/api/answers")
def grade(answer: Answer) -> dict:
    question = QUESTIONS.get(answer.question_id)
    if question is None:
        raise HTTPException(404, "Unknown question")
    correct = {lang: answer_id(question, lang) for lang in ("typescript", "python")}
    both = answer.typescript == correct["typescript"] and answer.python == correct["python"]
    return {"point": int(both), "correct": correct, "explanation": question.explanation}


@app.get("/api/cheatsheet")
def cheatsheet() -> list[Section]:
    return SHEET.sections


# Serves the built index.html and its assets as plain files. Registered last so
# it doesn't shadow the API, and absent until the web app is built.
if (QUIZ_DIR / "web" / "dist").is_dir():
    app.mount("/", StaticFiles(directory=QUIZ_DIR / "web" / "dist", html=True))
