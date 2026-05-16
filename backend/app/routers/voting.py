import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Act, FinalRanking, Participant, Rating
from ..schemas import RatingOut, RatingSubmit, Top10Out, Top10Submit
from ..static_config import get_config
from .rooms import _get_room_or_404

router = APIRouter()


def _get_participant_or_403(room_id: int, token: str, db: Session) -> Participant:
    participant = (
        db.query(Participant)
        .filter(Participant.token == token, Participant.room_id == room_id)
        .first()
    )
    if not participant:
        raise HTTPException(status_code=403, detail="Invalid participant token")
    return participant


def _rating_to_out(rating: Rating) -> RatingOut:
    return RatingOut(
        id=rating.id,
        act_id=rating.act_id,
        participant_id=rating.participant_id,
        song_score=rating.song_score,
        vocals_score=rating.vocals_score,
        staging_score=rating.staging_score,
        esc_factor_score=rating.esc_factor_score,
        meme_potential_score=rating.meme_potential_score,
        triggers=json.loads(rating.triggers or "[]"),
        submitted_at=rating.submitted_at,
    )


@router.post("/rating", response_model=RatingOut, status_code=201)
def submit_rating(
    room_code: str,
    body: RatingSubmit,
    x_participant_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    participant = _get_participant_or_403(room.id, x_participant_token, db)

    act = db.query(Act).filter(Act.id == body.act_id, Act.room_id == room.id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Act not found")
    if act.status != "voting_open":
        raise HTTPException(status_code=409, detail="Voting is not open for this act")

    allowed_trigger_ids = {trigger.id for trigger in get_config().triggers}
    unknown_triggers = sorted(set(body.triggers) - allowed_trigger_ids)
    if unknown_triggers:
        raise HTTPException(status_code=422, detail=f"Unknown triggers: {', '.join(unknown_triggers)}")

    existing = (
        db.query(Rating)
        .filter(Rating.participant_id == participant.id, Rating.act_id == act.id)
        .first()
    )
    triggers_json = json.dumps(body.triggers)

    if existing:
        existing.song_score = body.song_score
        existing.vocals_score = body.vocals_score
        existing.staging_score = body.staging_score
        existing.esc_factor_score = body.esc_factor_score
        existing.meme_potential_score = body.meme_potential_score
        existing.triggers = triggers_json
        existing.submitted_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(existing)
        return _rating_to_out(existing)

    rating = Rating(
        participant_id=participant.id,
        act_id=act.id,
        room_id=room.id,
        song_score=body.song_score,
        vocals_score=body.vocals_score,
        staging_score=body.staging_score,
        esc_factor_score=body.esc_factor_score,
        meme_potential_score=body.meme_potential_score,
        triggers=triggers_json,
    )
    db.add(rating)
    db.commit()
    db.refresh(rating)
    return _rating_to_out(rating)


@router.get("/rating/{act_id}", response_model=RatingOut)
def get_own_rating(
    room_code: str,
    act_id: int,
    x_participant_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    participant = _get_participant_or_403(room.id, x_participant_token, db)

    rating = (
        db.query(Rating)
        .filter(Rating.participant_id == participant.id, Rating.act_id == act_id, Rating.room_id == room.id)
        .first()
    )
    if not rating:
        raise HTTPException(status_code=404, detail="Rating not found")
    return _rating_to_out(rating)


@router.post("/top10", response_model=Top10Out, status_code=201)
def submit_top10(
    room_code: str,
    body: Top10Submit,
    x_participant_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    if not room.top10_open:
        raise HTTPException(status_code=409, detail="Top 10 voting is not open")

    participant = _get_participant_or_403(room.id, x_participant_token, db)

    eligible_act_ids = {
        a.id
        for a in db.query(Act.id)
        .filter(Act.room_id == room.id, Act.status != "pending")
        .all()
    }
    expected_count = min(10, len(eligible_act_ids))
    if expected_count == 0:
        raise HTTPException(status_code=409, detail="No performed acts are available for Top 10 voting")
    if len(body.rankings) != expected_count:
        label = "Top 10" if expected_count == 10 else f"Top {expected_count}"
        raise HTTPException(status_code=422, detail=f"Please submit a complete {label}")

    for aid in body.rankings:
        if aid not in eligible_act_ids:
            raise HTTPException(status_code=422, detail=f"Act {aid} is not eligible for Top 10 voting")

    if len(body.rankings) != len(set(body.rankings)):
        raise HTTPException(status_code=422, detail="Duplicate act IDs in rankings")

    rankings_json = json.dumps(body.rankings)
    existing = (
        db.query(FinalRanking)
        .filter(FinalRanking.participant_id == participant.id)
        .first()
    )

    if existing:
        existing.rankings = rankings_json
        existing.submitted_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(existing)
        return Top10Out(
            participant_id=existing.participant_id,
            rankings=json.loads(existing.rankings),
            submitted_at=existing.submitted_at,
        )

    ranking = FinalRanking(
        participant_id=participant.id,
        room_id=room.id,
        rankings=rankings_json,
    )
    db.add(ranking)
    db.commit()
    db.refresh(ranking)
    return Top10Out(
        participant_id=ranking.participant_id,
        rankings=json.loads(ranking.rankings),
        submitted_at=ranking.submitted_at,
    )


@router.get("/top10", response_model=Top10Out)
def get_own_top10(
    room_code: str,
    x_participant_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    participant = _get_participant_or_403(room.id, x_participant_token, db)

    ranking = (
        db.query(FinalRanking)
        .filter(FinalRanking.participant_id == participant.id)
        .first()
    )
    if not ranking:
        raise HTTPException(status_code=404, detail="Top 10 not submitted yet")
    return Top10Out(
        participant_id=ranking.participant_id,
        rankings=json.loads(ranking.rankings),
        submitted_at=ranking.submitted_at,
    )
