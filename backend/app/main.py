import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import notes, patients

logger = logging.getLogger("app")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.seed_on_startup:
        from .seed import seed_if_empty

        seed_if_empty()
    yield


app = FastAPI(title="Healthcare Dashboard API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    logger.info(
        "%s %s -> %s (%.1f ms)", request.method, request.url.path, response.status_code,
        (time.perf_counter() - start) * 1000,
    )
    return response


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


app.include_router(patients.router)
app.include_router(notes.router)
