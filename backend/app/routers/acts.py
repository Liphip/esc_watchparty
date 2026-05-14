from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Act, PartyRoom
from ..schemas import ActCreate, ActOut, ActUpdate
from .rooms import _get_room_or_404, _require_admin

router = APIRouter()

VALID_STATUSES = {"pending", "voting_open", "voting_locked", "done"}


def _get_act_or_404(act_id: int, room: PartyRoom, db: Session) -> Act:
    act = db.query(Act).filter(Act.id == act_id, Act.room_id == room.id).first()
    if not act:
        raise HTTPException(status_code=404, detail="Act not found")
    return act


@router.get("", response_model=list[ActOut])
def list_acts(room_code: str, db: Session = Depends(get_db)):
    room = _get_room_or_404(room_code, db)
    return (
        db.query(Act)
        .filter(Act.room_id == room.id)
        .order_by(Act.running_order)
        .all()
    )


@router.post("", response_model=ActOut, status_code=201)
def create_act(
    room_code: str,
    body: ActCreate,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    act = Act(room_id=room.id, **body.model_dump())
    db.add(act)
    db.commit()
    db.refresh(act)
    return act


@router.put("/{act_id}", response_model=ActOut)
def update_act(
    room_code: str,
    act_id: int,
    body: ActUpdate,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    act = _get_act_or_404(act_id, room, db)
    if body.status is not None and body.status not in VALID_STATUSES:
        raise HTTPException(status_code=422, detail=f"Invalid status '{body.status}'")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(act, field, value)
    db.commit()
    db.refresh(act)
    return act


@router.delete("/{act_id}", status_code=204)
def delete_act(
    room_code: str,
    act_id: int,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    act = _get_act_or_404(act_id, room, db)
    db.delete(act)
    db.commit()


@router.post("/{act_id}/set-current", response_model=ActOut)
def set_current_act(
    room_code: str,
    act_id: int,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    new_current = _get_act_or_404(act_id, room, db)

    # Determine if we're going backwards by comparing running_order of old current
    old_current = db.query(Act).filter(Act.room_id == room.id, Act.is_current == True).first()
    going_backwards = (
        old_current is not None
        and new_current.running_order < old_current.running_order
    )

    if old_current is not None and old_current.id != new_current.id:
        if old_current.status == "voting_open":
            old_current.status = "voting_locked"
        elif old_current.status == "voting_locked":
            old_current.status = "done"

    db.query(Act).filter(Act.room_id == room.id).update({"is_current": False})
    new_current.is_current = True

    if going_backwards:
        new_current.status = "pending"

    db.commit()
    db.refresh(new_current)
    return new_current


@router.post("/{act_id}/open-voting", response_model=ActOut)
def open_voting(
    room_code: str,
    act_id: int,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    act = _get_act_or_404(act_id, room, db)
    old_current = db.query(Act).filter(Act.room_id == room.id, Act.is_current == True).first()
    if old_current is not None and old_current.id != act.id:
        if old_current.status == "voting_open":
            old_current.status = "voting_locked"
        elif old_current.status == "voting_locked":
            old_current.status = "done"
    db.query(Act).filter(Act.room_id == room.id, Act.status == "voting_open", Act.id != act.id).update({"status": "voting_locked"})
    db.query(Act).filter(Act.room_id == room.id).update({"is_current": False})
    act.is_current = True
    act.status = "voting_open"
    db.commit()
    db.refresh(act)
    return act


@router.post("/{act_id}/lock-voting", response_model=ActOut)
def lock_voting(
    room_code: str,
    act_id: int,
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    room = _get_room_or_404(room_code, db)
    _require_admin(room, x_admin_token)
    act = _get_act_or_404(act_id, room, db)
    act.status = "voting_locked"
    db.commit()
    db.refresh(act)
    return act
