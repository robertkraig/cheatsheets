"""HTTP endpoints. The logic behind the API lives in service.py."""

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from .schemas import Answer, PublicQuestion, Result, Section, Topic
from .service import QUIZ_DIR, NotFoundError, quiz

DIST = QUIZ_DIR / "web" / "dist"

api = APIRouter(prefix="/api")
web = APIRouter(include_in_schema=False)


@api.get("/topics")
def topics() -> list[Topic]:
    return quiz.topics()


@api.get("/questions")
def questions(
    count: int = Query(10, ge=1, le=500), topic: str | None = None
) -> list[PublicQuestion]:
    try:
        return quiz.pick_questions(count, topic)
    except NotFoundError as e:
        raise HTTPException(404, str(e)) from e


@api.post("/answers")
def grade(answer: Answer) -> Result:
    try:
        return quiz.grade(answer)
    except NotFoundError as e:
        raise HTTPException(404, str(e)) from e


@api.get("/cheatsheet")
def cheatsheet() -> list[Section]:
    return quiz.cheatsheet()


# Every other path gets the same index.html, and the router in web/src/main.tsx
# decides what to show.
@web.get("/{path:path}")
def web_app(path: str) -> FileResponse:
    if path == "api" or path.startswith("api/"):
        raise HTTPException(404, "Unknown API path")
    if not (DIST / "index.html").is_file():
        raise HTTPException(503, "Web app not built yet. Run `make build`.")
    return FileResponse(DIST / "index.html")
