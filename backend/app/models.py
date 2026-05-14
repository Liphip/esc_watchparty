from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


class PartyRoom(Base):
    __tablename__ = "party_rooms"

    id = Column(Integer, primary_key=True, index=True)
    room_code = Column(String(6), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    admin_token = Column(String, nullable=False)
    reveal_results = Column(Boolean, default=False, nullable=False)
    top10_open = Column(Boolean, default=False, nullable=False)

    participants = relationship("Participant", back_populates="room", cascade="all, delete-orphan")
    acts = relationship("Act", back_populates="room", cascade="all, delete-orphan")
    ratings = relationship("Rating", back_populates="room", cascade="all, delete-orphan")
    final_rankings = relationship("FinalRanking", back_populates="room", cascade="all, delete-orphan")


class Participant(Base):
    __tablename__ = "participants"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("party_rooms.id"), nullable=False)
    display_name = Column(String, nullable=False)
    token = Column(String, nullable=False, unique=True)
    joined_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    room = relationship("PartyRoom", back_populates="participants")
    ratings = relationship("Rating", back_populates="participant", cascade="all, delete-orphan")
    final_ranking = relationship("FinalRanking", back_populates="participant", uselist=False, cascade="all, delete-orphan")


class Act(Base):
    __tablename__ = "acts"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("party_rooms.id"), nullable=False)
    country = Column(String, nullable=False)
    artist = Column(String, nullable=True)
    title = Column(String, nullable=True)
    running_order = Column(Integer, nullable=False)
    status = Column(String, default="pending", nullable=False)
    is_current = Column(Boolean, default=False, nullable=False)

    room = relationship("PartyRoom", back_populates="acts")
    ratings = relationship("Rating", back_populates="act", cascade="all, delete-orphan")


class Rating(Base):
    __tablename__ = "ratings"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(Integer, ForeignKey("participants.id"), nullable=False)
    act_id = Column(Integer, ForeignKey("acts.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("party_rooms.id"), nullable=False)
    song_score = Column(Integer, nullable=False)
    vocals_score = Column(Integer, nullable=False)
    staging_score = Column(Integer, nullable=False)
    esc_factor_score = Column(Integer, nullable=False)
    meme_potential_score = Column(Integer, nullable=False)
    triggers = Column(String, default="[]", nullable=False)
    submitted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    __table_args__ = (UniqueConstraint("participant_id", "act_id", name="uq_rating_participant_act"),)

    participant = relationship("Participant", back_populates="ratings")
    act = relationship("Act", back_populates="ratings")
    room = relationship("PartyRoom", back_populates="ratings")


class FinalRanking(Base):
    __tablename__ = "final_rankings"

    id = Column(Integer, primary_key=True, index=True)
    participant_id = Column(Integer, ForeignKey("participants.id"), nullable=False, unique=True)
    room_id = Column(Integer, ForeignKey("party_rooms.id"), nullable=False)
    rankings = Column(String, default="[]", nullable=False)
    submitted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    participant = relationship("Participant", back_populates="final_ranking")
    room = relationship("PartyRoom", back_populates="final_rankings")
