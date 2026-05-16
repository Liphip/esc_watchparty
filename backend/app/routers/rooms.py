import random
import string
import uuid

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Act, PartyRoom, Participant
from ..schemas import RoomCreated, RoomInfo, RoomState, ActSummary
from ..static_config import get_config

router = APIRouter()


def _generate_room_code(db: Session) -> str:
    chars = string.ascii_uppercase + string.digits
    while True:
        code = "".join(random.choices(chars, k=6))
        if not db.query(PartyRoom).filter(PartyRoom.room_code == code).first():
            return code


def _get_room_or_404(room_code: str, db: Session) -> PartyRoom:
    room = db.query(PartyRoom).filter(PartyRoom.room_code == room_code).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return room


def _require_admin(room: PartyRoom, x_admin_token: str = "") -> None:
    if x_admin_token != room.admin_token:
        raise HTTPException(status_code=403, detail="Invalid admin token")


def _current_act_summary(room: PartyRoom) -> ActSummary | None:
    act = next((a for a in room.acts if a.is_current), None)
    if act is None:
        return None
    return ActSummary.model_validate(act)


@router.post("", response_model=RoomCreated, status_code=201)
def create_room(db: Session = Depends(get_db)):
    room = PartyRoom(
        room_code=_generate_room_code(db),
        admin_token=str(uuid.uuid4()),
    )
    db.add(room)
    db.flush()

    for act_config in sorted(get_config().acts, key=lambda act: act.running_order):
        db.add(
            Act(
                room_id=room.id,
                country=act_config.country,
                artist=act_config.artist,
                title=act_config.title,
                running_order=act_config.running_order,
            )
        )

    db.commit()
    db.refresh(room)
    return RoomCreated(room_id=room.id, room_code=room.room_code, admin_token=room.admin_token)


@router.get("/{room_code}", response_model=RoomInfo)
def get_room(room_code: str, db: Session = Depends(get_db)):
    room = _get_room_or_404(room_code, db)
    return RoomInfo(
        id=room.id,
        room_code=room.room_code,
        reveal_results=room.reveal_results,
        top10_open=room.top10_open,
        current_act=_current_act_summary(room),
    )


@router.post("/{room_code}/reveal")
def toggle_reveal(
    room_code: str,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    room.reveal_results = not room.reveal_results
    db.commit()
    return {"reveal_results": room.reveal_results}


@router.post("/{room_code}/top10/open")
def open_top10(
    room_code: str,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    room.top10_open = True
    db.commit()
    return {"top10_open": room.top10_open}


@router.post("/{room_code}/top10/close")
def close_top10(
    room_code: str,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    room.top10_open = False
    db.commit()
    return {"top10_open": room.top10_open}


@router.get("/{room_code}/state", response_model=RoomState)
def get_state(room_code: str, db: Session = Depends(get_db)):
    room = _get_room_or_404(room_code, db)
    current = _current_act_summary(room)
    return RoomState(
        current_act_id=current.id if current else None,
        current_act=current,
        voting_status=current.status if current else None,
        participants_count=db.query(Participant).filter(Participant.room_id == room.id).count(),
        top10_open=room.top10_open,
        reveal_results=room.reveal_results,
    )
