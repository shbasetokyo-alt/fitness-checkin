import json
import random
import time
from datetime import date, datetime, timedelta

from .database import get_conn
from . import schemas

EXERCISE_TYPES = [
    {"value": "running", "label": "跑步", "icon": "🏃", "calPerMin": 10},
    {"value": "chest", "label": "胸部训练", "icon": "🏋️", "calPerMin": 8},
    {"value": "back", "label": "背部训练", "icon": "🧗", "calPerMin": 8},
    {"value": "leg", "label": "腿部训练", "icon": "🦵", "calPerMin": 9},
    {"value": "shoulder", "label": "肩部训练", "icon": "🤸", "calPerMin": 7},
    {"value": "yoga", "label": "瑜伽", "icon": "🧘", "calPerMin": 4},
    {"value": "cycling", "label": "骑行", "icon": "🚴", "calPerMin": 7},
    {"value": "swimming", "label": "游泳", "icon": "🏊", "calPerMin": 9},
    {"value": "walking", "label": "快走", "icon": "🚶", "calPerMin": 5},
]
TYPE_MAP = {t["value"]: t for t in EXERCISE_TYPES}


def fmt(d: date) -> str:
    return d.strftime("%Y-%m-%d")


def now_iso() -> str:
    return datetime.now().isoformat()


def week_range(today: date):
    monday = today - timedelta(days=today.weekday())
    sunday = monday + timedelta(days=6)
    return monday, sunday


def calc_streak(dates):
    dset = set(dates)
    if not dset:
        return 0
    cur = date.today()
    if fmt(cur) not in dset:
        cur = cur - timedelta(days=1)
    n = 0
    while fmt(cur) in dset:
        n += 1
        cur -= timedelta(days=1)
    return n


def calc_calories(exercise_type: str, duration: int) -> int:
    per_min = TYPE_MAP.get(exercise_type, {}).get("calPerMin", 6)
    return round(per_min * duration)


# ---------------- 用户 ----------------
def init_user(user_id=None):
    conn = get_conn()
    if not user_id:
        user_id = "u_" + str(int(time.time() * 1000))
    row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
    if not row:
        conn.execute(
            "INSERT INTO users (user_id, nick_name, avatar_url, streak_days, total_checkins, total_minutes, created_at)"
            " VALUES (?, ?, '', 0, 0, 0, ?)",
            (user_id, "健身用户" + str(random.randint(0, 999)), now_iso()),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row)


def get_user(user_id):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def update_user(user_id, payload: schemas.UserUpdate):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
    if not row:
        conn.close()
        return None
    data = dict(row)
    if payload.nick_name is not None:
        data["nick_name"] = payload.nick_name
    if payload.avatar_url is not None:
        data["avatar_url"] = payload.avatar_url
    conn.execute(
        "UPDATE users SET nick_name = ?, avatar_url = ? WHERE user_id = ?",
        (data["nick_name"], data["avatar_url"], user_id),
    )
    conn.commit()
    conn.close()
    return data


# ---------------- 打卡 ----------------
def _row_to_checkin(row):
    d = dict(row)
    d["images"] = json.loads(d.get("images") or "[]")
    return d


def list_checkins(user_id):
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM checkins WHERE user_id = ? ORDER BY checkin_date ASC, created_at ASC",
        (user_id,),
    ).fetchall()
    conn.close()
    return [_row_to_checkin(r) for r in rows]


def get_checkin(checkin_id):
    conn = get_conn()
    row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    conn.close()
    return _row_to_checkin(row) if row else None


def recompute_user(user_id):
    conn = get_conn()
    rows = conn.execute("SELECT * FROM checkins WHERE user_id = ?", (user_id,)).fetchall()
    items = [dict(r) for r in rows]
    total_minutes = sum(i["duration"] for i in items)
    total_checkins = len({i["checkin_date"] for i in items})
    streak = calc_streak([i["checkin_date"] for i in items])
    conn.execute(
        "UPDATE users SET streak_days = ?, total_checkins = ?, total_minutes = ? WHERE user_id = ?",
        (streak, total_checkins, total_minutes, user_id),
    )
    conn.commit()
    conn.close()


def create_checkin(payload: schemas.CheckinCreate):
    conn = get_conn()
    user = conn.execute("SELECT * FROM users WHERE user_id = ?", (payload.user_id,)).fetchone()
    if not user:
        conn.close()
        return None
    checkin_id = "c_" + str(int(time.time() * 1000)) + str(random.randint(0, 999))
    calories = calc_calories(payload.exercise_type, payload.duration)
    conn.execute(
        "INSERT INTO checkins (id, user_id, exercise_type, duration, intensity, calories, note, images, checkin_date, created_at)"
        " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            checkin_id, payload.user_id, payload.exercise_type, payload.duration,
            payload.intensity, calories, payload.note,
            json.dumps(payload.images), payload.checkin_date, now_iso(),
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    conn.close()
    recompute_user(payload.user_id)
    return _row_to_checkin(row)


def update_checkin(checkin_id, payload: schemas.CheckinUpdate):
    conn = get_conn()
    row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    if not row:
        conn.close()
        return None
    cur = dict(row)
    exercise_type = payload.exercise_type if payload.exercise_type is not None else cur["exercise_type"]
    duration = payload.duration if payload.duration is not None else cur["duration"]
    intensity = payload.intensity if payload.intensity is not None else cur["intensity"]
    note = payload.note if payload.note is not None else cur["note"]
    calories = calc_calories(exercise_type, duration)
    conn.execute(
        "UPDATE checkins SET exercise_type = ?, duration = ?, intensity = ?, note = ?, calories = ? WHERE id = ?",
        (exercise_type, duration, intensity, note, calories, checkin_id),
    )
    conn.commit()
    new_row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    user_id = cur["user_id"]
    conn.close()
    recompute_user(user_id)
    return _row_to_checkin(new_row)


def delete_checkin(checkin_id):
    conn = get_conn()
    row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    if not row:
        conn.close()
        return False
    user_id = dict(row)["user_id"]
    conn.execute("DELETE FROM checkins WHERE id = ?", (checkin_id,))
    conn.commit()
    conn.close()
    recompute_user(user_id)
    return True


# ---------------- 统计 ----------------
def get_stats(user_id, period):
    today = date.today()
    if period == "month":
        start = today.replace(day=1)
        end = today
    else:
        start, end = week_range(today)
    start_s, end_s = fmt(start), fmt(end)

    items = list_checkins(user_id)
    filtered = [i for i in items if start_s <= i["checkin_date"] <= end_s]

    stats = {
        "total_checkins": len({i["checkin_date"] for i in filtered}),
        "total_minutes": sum(i["duration"] for i in filtered),
        "total_calories": sum(i["calories"] for i in filtered),
    }

    dist_map = {}
    for i in filtered:
        d = dist_map.setdefault(i["exercise_type"], {"count": 0, "minutes": 0})
        d["count"] += 1
        d["minutes"] += i["duration"]
    type_dist = []
    for key, v in dist_map.items():
        meta = TYPE_MAP.get(key, {"label": key, "icon": "🏃"})
        type_dist.append({
            "value": key, "label": meta["label"], "icon": meta["icon"],
            "count": v["count"], "minutes": v["minutes"],
        })
    type_dist.sort(key=lambda x: x["count"], reverse=True)

    trend = []
    for k in range(6, -1, -1):
        d = today - timedelta(days=k)
        d_s = fmt(d)
        minutes = sum(i["duration"] for i in items if i["checkin_date"] == d_s)
        trend.append({"date": d_s, "label": "%d/%d" % (d.month, d.day), "minutes": minutes})

    stats["type_dist"] = type_dist
    stats["trend"] = trend
    return stats


# ---------------- 目标 ----------------
def get_goal(user_id):
    conn = get_conn()
    row = conn.execute("SELECT * FROM goals WHERE user_id = ?", (user_id,)).fetchone()
    conn.close()
    if row:
        return dict(row)
    return {"user_id": user_id, "week_days": 7}


def set_goal(user_id, payload: schemas.GoalUpdate):
    conn = get_conn()
    conn.execute(
        "INSERT INTO goals (user_id, week_days) VALUES (?, ?)"
        " ON CONFLICT(user_id) DO UPDATE SET week_days = excluded.week_days",
        (user_id, payload.week_days),
    )
    conn.commit()
    conn.close()
    return {"user_id": user_id, "week_days": payload.week_days}


# ---------------- 体重 ----------------
def list_weights(user_id):
    conn = get_conn()
    rows = conn.execute(
        "SELECT * FROM weights WHERE user_id = ? ORDER BY date ASC, created_at ASC",
        (user_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def add_weight(payload: schemas.WeightCreate):
    conn = get_conn()
    exist = conn.execute(
        "SELECT * FROM weights WHERE user_id = ? AND date = ?",
        (payload.user_id, payload.date),
    ).fetchone()
    if exist:
        wid = dict(exist)["id"]
        conn.execute(
            "UPDATE weights SET weight = ? WHERE id = ?",
            (payload.weight, wid),
        )
    else:
        wid = "w_" + str(int(time.time() * 1000))
        conn.execute(
            "INSERT INTO weights (id, user_id, weight, date, created_at) VALUES (?, ?, ?, ?, ?)",
            (wid, payload.user_id, payload.weight, payload.date, now_iso()),
        )
    conn.commit()
    row = conn.execute("SELECT * FROM weights WHERE id = ?", (wid,)).fetchone()
    conn.close()
    return dict(row)
