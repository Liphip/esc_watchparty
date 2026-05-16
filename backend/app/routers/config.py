from fastapi import APIRouter

from ..schemas import AppConfig
from ..static_config import get_config

router = APIRouter()


@router.get("", response_model=AppConfig)
def read_config():
    return get_config()
