import ast

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.questions import correct_ids, load_questions
from app.service import QUIZ_DIR, quiz

client = TestClient(app)


@pytest.mark.parametrize("q", quiz.questions.values(), ids=lambda q: q.id)
def test_python_answers_parse(q):
    # Wrapped in an async function so `await` and `return` are allowed.
    body = "\n".join("    " + line for line in q.python.answer.splitlines())
    ast.parse(f"async def _():\n{body}")


def test_questions_do_not_reveal_answers():
    data = client.get("/api/questions?count=500").json()
    assert len(data) == len(quiz.questions)
    for q in data:
        assert set(q) == {"id", "topic", "subject", "prompt", "typescript", "python", "help"}
        assert all(set(c) == {"id", "code"} for c in q["typescript"] + q["python"])


def test_order_is_random():
    orders = {tuple(q["id"] for q in client.get("/api/questions?count=500").json()) for _ in range(5)}
    assert len(orders) > 1


def test_topic_filter():
    topic = client.get("/api/topics").json()[0]
    data = client.get("/api/questions", params={"count": 500, "topic": topic["name"]}).json()
    assert len(data) == topic["count"]
    assert {q["topic"] for q in data} == {topic["name"]}
    assert client.get("/api/questions?topic=nope").status_code == 404


@pytest.mark.parametrize("ts_ok,py_ok,point", [(1, 1, 1), (1, 0, 0), (0, 1, 0), (0, 0, 0)])
def test_point_needs_both_languages(ts_ok, py_ok, point):
    q = next(iter(quiz.questions.values()))
    correct = correct_ids(q)
    body = {
        "question_id": q.id,
        "typescript": correct.typescript if ts_ok else "wrong",
        "python": correct.python if py_ok else "wrong",
    }
    assert client.post("/api/answers", json=body).json()["point"] == point


def test_cheatsheet_is_complete_markdown():
    sections = client.get("/api/cheatsheet").json()
    source = (QUIZ_DIR.parent / "JavaScriptToPythonDev.md").read_text(encoding="utf-8")
    assert "".join(s["markdown"] for s in sections) == source
    slugs = [s["slug"] for s in sections]
    assert len(set(slugs)) == len(slugs)
    for q in client.get("/api/questions?count=500").json():
        assert {h["slug"] for h in q["help"]} <= set(slugs)


def test_code_comments_are_not_headings():
    titles = [s.title for s in quiz.sheet.sections]
    assert "Slicing" in titles
    assert "Step/stride" not in titles


def test_bad_help_heading_is_rejected(tmp_path):
    bad = tmp_path / "q.yaml"
    half = "{answer: a, wrong: [b, c]}"
    bad.write_text(
        f"- {{id: x, topic: t, subject: s, prompt: p, typescript: {half}, python: {half}, explanation: e, help: [Nope]}}"
    )
    with pytest.raises(ValueError, match="'x'.*'Nope' does not exist"):
        load_questions(bad, quiz.sheet)


def test_page_paths_share_one_index_html():
    home = client.get("/")
    assert home.status_code == 200
    assert client.get("/cheatsheet").text == home.text
    assert client.get("/any/other/page").text == home.text


def test_unknown_api_and_asset_paths_are_404():
    assert client.get("/api/nope").status_code == 404
    assert client.get("/assets/nope.js").status_code == 404
