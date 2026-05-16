from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import acts, config, participants, results, rooms, voting
from .static_config import get_config


def create_tables():
    Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    get_config()
    yield


app = FastAPI(title="ESC Watchparty Scoreboard", version="1.0.0", lifespan=lifespan)

# Allow all origins to support localhost development and LAN IP access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["health"])
def health_check():
    return {"status": "ok", "service": "ESC Watchparty Scoreboard"}


# Rooms
app.include_router(rooms.router, prefix="/api/rooms", tags=["rooms"])

# Static configuration
app.include_router(config.router, prefix="/api/config", tags=["config"])

# Participants (nested under room_code)
app.include_router(
    participants.router,
    prefix="/api/rooms/{room_code}/participants",
    tags=["participants"],
)

# Acts
app.include_router(
    acts.router,
    prefix="/api/rooms/{room_code}/acts",
    tags=["acts"],
)

# Voting
app.include_router(
    voting.router,
    prefix="/api/rooms/{room_code}/vote",
    tags=["voting"],
)

# Results
app.include_router(
    results.router,
    prefix="/api/rooms/{room_code}/results",
    tags=["results"],
)
