from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


# ── Static App Config ────────────────────────────────────────────────────────

class StaticActConfig(BaseModel):
    country: str = Field(..., min_length=1, max_length=64)
    artist: Optional[str] = None
    title: Optional[str] = None
    running_order: int = Field(..., ge=1)


class TriggerConfig(BaseModel):
    id: str = Field(..., min_length=1, max_length=64, pattern=r"^[a-z0-9_:-]+$")
    label: str = Field(..., min_length=1, max_length=64)
    emoji: Optional[str] = None


class AppConfig(BaseModel):
    acts: List[StaticActConfig] = Field(default_factory=list)
    triggers: List[TriggerConfig] = Field(default_factory=list)

    @field_validator("acts")
    @classmethod
    def act_running_order_must_be_unique(cls, acts: List[StaticActConfig]) -> List[StaticActConfig]:
        running_orders = [act.running_order for act in acts]
        if len(running_orders) != len(set(running_orders)):
            raise ValueError("Act running_order values must be unique")
        return acts

    @field_validator("triggers")
    @classmethod
    def trigger_ids_must_be_unique(cls, triggers: List[TriggerConfig]) -> List[TriggerConfig]:
        trigger_ids = [trigger.id for trigger in triggers]
        if len(trigger_ids) != len(set(trigger_ids)):
            raise ValueError("Trigger ids must be unique")
        return triggers


# ── PartyRoom ────────────────────────────────────────────────────────────────

class RoomCreate(BaseModel):
    pass


class RoomCreated(BaseModel):
    room_id: int
    room_code: str
    admin_token: str


class ActSummary(BaseModel):
    id: int
    country: str
    artist: Optional[str]
    title: Optional[str]
    running_order: int
    status: str
    is_current: bool

    model_config = {"from_attributes": True}


class RoomInfo(BaseModel):
    id: int
    room_code: str
    reveal_results: bool
    top10_open: bool
    current_act: Optional[ActSummary]

    model_config = {"from_attributes": True}


class RoomState(BaseModel):
    current_act_id: Optional[int]
    current_act: Optional[ActSummary]
    voting_status: Optional[str]
    participants_count: int
    top10_open: bool
    reveal_results: bool


# ── Participant ───────────────────────────────────────────────────────────────

class ParticipantJoin(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=64)

    @field_validator("display_name")
    @classmethod
    def display_name_must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Display name is required")
        return stripped


class ParticipantJoined(BaseModel):
    participant_id: int
    token: str
    display_name: str


class ParticipantOut(BaseModel):
    id: int
    display_name: str
    joined_at: datetime

    model_config = {"from_attributes": True}


# ── Act ───────────────────────────────────────────────────────────────────────

class ActCreate(BaseModel):
    country: str = Field(..., min_length=1, max_length=64)
    artist: Optional[str] = None
    title: Optional[str] = None
    running_order: int = Field(..., ge=1)


class ActUpdate(BaseModel):
    country: Optional[str] = Field(None, min_length=1, max_length=64)
    artist: Optional[str] = None
    title: Optional[str] = None
    running_order: Optional[int] = Field(None, ge=1)
    status: Optional[str] = None


class ActOut(BaseModel):
    id: int
    room_id: int
    country: str
    artist: Optional[str]
    title: Optional[str]
    running_order: int
    status: str
    is_current: bool

    model_config = {"from_attributes": True}


# ── Rating ────────────────────────────────────────────────────────────────────

class RatingSubmit(BaseModel):
    act_id: int
    song_score: int = Field(..., ge=1, le=10)
    vocals_score: int = Field(..., ge=1, le=10)
    staging_score: int = Field(..., ge=1, le=10)
    esc_factor_score: int = Field(..., ge=1, le=10)
    meme_potential_score: int = Field(..., ge=1, le=10)
    triggers: List[str] = Field(default_factory=list)


class RatingOut(BaseModel):
    id: int
    act_id: int
    participant_id: int
    song_score: int
    vocals_score: int
    staging_score: int
    esc_factor_score: int
    meme_potential_score: int
    triggers: List[str]
    submitted_at: datetime

    model_config = {"from_attributes": True}


# ── FinalRanking ──────────────────────────────────────────────────────────────

class Top10Submit(BaseModel):
    rankings: List[int] = Field(..., min_length=1, max_length=10)


class Top10Out(BaseModel):
    participant_id: int
    rankings: List[int]
    submitted_at: datetime

    model_config = {"from_attributes": True}


# ── Results ───────────────────────────────────────────────────────────────────

class LeaderboardEntry(BaseModel):
    act_id: int
    country: str
    artist: Optional[str]
    title: Optional[str]
    total_points: int
    rank: int


class PerActStats(BaseModel):
    act_id: int
    country: str
    avg_song: float
    avg_vocals: float
    avg_staging: float
    avg_esc_factor: float
    avg_meme: float
    avg_overall: float
    polarization: float
    trigger_counts: Dict[str, int]


class VoterStats(BaseModel):
    participant_id: int
    display_name: str
    harshness_score: float
    contrarian_score: float


class Awards(BaseModel):
    most_chaotic_act: Optional[str]
    most_polarizing_act: Optional[str]
    robbed_act: Optional[str]
    most_meme_worthy_act: Optional[str]
    harshest_voter: Optional[str]
    kindest_voter: Optional[str]
    most_contrarian_voter: Optional[str]


class Participation(BaseModel):
    total_participants: int
    top10_submitted_count: int
    ratings_count: int


class ResultsOut(BaseModel):
    leaderboard: List[LeaderboardEntry]
    per_act_stats: List[PerActStats]
    voter_stats: List[VoterStats]
    awards: Awards
    participation: Participation
