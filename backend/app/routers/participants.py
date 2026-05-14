import uuid

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import PartyRoom, Participant
from ..schemas import ParticipantJoin, ParticipantJoined, ParticipantOut
from .rooms import _get_room_or_404, _require_admin

router = APIRouter()


@router.post("", response_model=ParticipantJoined, status_code=201)
def join_room(
    room_code: str,
    body: ParticipantJoin,
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    participant = Participant(
        room_id=room.id,
        display_name=body.display_name.strip(),
        token=str(uuid.uuid4()),
    )
    db.add(participant)
    db.commit()
    db.refresh(participant)
    return ParticipantJoined(
        participant_id=participant.id,
        token=participant.token,
        display_name=participant.display_name,
    )


@router.get("", response_model=list[ParticipantOut])
def list_participants(
    room_code: str,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    return (
        db.query(Participant)
        .filter(Participant.room_id == room.id)
        .order_by(Participant.joined_at)
        .all()
    )
