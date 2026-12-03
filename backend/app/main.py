from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .database import init_db
from . import crud, schemas

app = FastAPI(title="fitness-checkin API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    init_db()


@app.get("/")
def health():
    return {"status": "ok", "service": "fitness-checkin"}


# ---------------- 用户 ----------------
@app.post("/api/users/init", response_model=schemas.UserOut)
def user_init(payload: schemas.UserInit):
    return crud.init_user(payload.user_id)


@app.get("/api/users/{user_id}", response_model=schemas.UserOut)
def user_get(user_id: str):
    data = crud.get_user(user_id)
    if not data:
        raise HTTPException(status_code=404, detail="用户不存在")
    return data


@app.put("/api/users/{user_id}", response_model=schemas.UserOut)
def user_update(user_id: str, payload: schemas.UserUpdate):
    data = crud.update_user(user_id, payload)
    if not data:
        raise HTTPException(status_code=404, detail="用户不存在")
    return data


# ---------------- 打卡 ----------------
@app.get("/api/checkins", response_model=list[schemas.CheckinOut])
def checkin_list(user_id: str = Query(alias="userId")):
    return crud.list_checkins(user_id)


@app.post("/api/checkins", response_model=schemas.CheckinOut, status_code=201)
def checkin_create(payload: schemas.CheckinCreate):
    data = crud.create_checkin(payload)
    if not data:
        raise HTTPException(status_code=404, detail="用户不存在")
    return data


@app.get("/api/checkins/{checkin_id}", response_model=schemas.CheckinOut)
def checkin_get(checkin_id: str):
    data = crud.get_checkin(checkin_id)
    if not data:
        raise HTTPException(status_code=404, detail="记录不存在")
    return data


@app.put("/api/checkins/{checkin_id}", response_model=schemas.CheckinOut)
def checkin_update(checkin_id: str, payload: schemas.CheckinUpdate):
    data = crud.update_checkin(checkin_id, payload)
    if not data:
        raise HTTPException(status_code=404, detail="记录不存在")
    return data


@app.delete("/api/checkins/{checkin_id}")
def checkin_delete(checkin_id: str):
    if not crud.delete_checkin(checkin_id):
        raise HTTPException(status_code=404, detail="记录不存在")
    return {"deleted": checkin_id}


# ---------------- 统计 ----------------
@app.get("/api/stats", response_model=schemas.StatsOut)
def stats(user_id: str = Query(alias="userId"), period: str = "week"):
    if period not in ("week", "month"):
        raise HTTPException(status_code=422, detail="period 仅支持 week 或 month")
    return crud.get_stats(user_id, period)


# ---------------- 目标 ----------------
@app.get("/api/goals/{user_id}", response_model=schemas.GoalOut)
def goal_get(user_id: str):
    return crud.get_goal(user_id)


@app.put("/api/goals/{user_id}", response_model=schemas.GoalOut)
def goal_set(user_id: str, payload: schemas.GoalUpdate):
    return crud.set_goal(user_id, payload)


# ---------------- 体重 ----------------
@app.get("/api/weights", response_model=list[schemas.WeightOut])
def weight_list(user_id: str = Query(alias="userId")):
    return crud.list_weights(user_id)


@app.post("/api/weights", response_model=schemas.WeightOut, status_code=201)
def weight_create(payload: schemas.WeightCreate):
    return crud.add_weight(payload)
