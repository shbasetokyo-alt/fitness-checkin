from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class UserInit(CamelModel):
    user_id: Optional[str] = None


class UserUpdate(CamelModel):
    nick_name: Optional[str] = None
    avatar_url: Optional[str] = None


class UserOut(CamelModel):
    user_id: str
    nick_name: str
    avatar_url: str
    streak_days: int
    total_checkins: int
    total_minutes: int
    created_at: str


class CheckinCreate(CamelModel):
    user_id: str
    exercise_type: str
    duration: int = Field(gt=0, le=1000)
    intensity: str = "medium"
    note: str = ""
    images: List[str] = []
    checkin_date: str


class CheckinUpdate(CamelModel):
    exercise_type: Optional[str] = None
    duration: Optional[int] = Field(default=None, gt=0, le=1000)
    intensity: Optional[str] = None
    note: Optional[str] = None


class CheckinOut(CamelModel):
    id: str
    user_id: str
    exercise_type: str
    duration: int
    intensity: str
    calories: int
    note: str
    images: List[str]
    checkin_date: str
    created_at: str


class GoalOut(CamelModel):
    user_id: str
    week_days: int


class GoalUpdate(CamelModel):
    week_days: int = Field(ge=3, le=7)


class WeightCreate(CamelModel):
    user_id: str
    weight: float = Field(gt=20, le=300)
    date: str


class WeightOut(CamelModel):
    id: str
    user_id: str
    weight: float
    date: str
    created_at: str


class TypeDist(CamelModel):
    value: str
    label: str
    icon: str
    count: int
    minutes: int


class TrendItem(CamelModel):
    date: str
    label: str
    minutes: int


class StatsOut(CamelModel):
    total_checkins: int
    total_minutes: int
    total_calories: int
    type_dist: List[TypeDist]
    trend: List[TrendItem]
