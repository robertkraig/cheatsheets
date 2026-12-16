from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from . import router

app = FastAPI(title="Cheat Sheet Quiz")
app.include_router(router.api)
app.mount("/assets", StaticFiles(directory=router.DIST / "assets", check_dir=False))
app.include_router(router.web)  # Last, because it matches every path.
