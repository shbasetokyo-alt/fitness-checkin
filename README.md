# 健身打卡小程序 fitness-checkin

![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![WeChat Mini Program](https://img.shields.io/badge/WeChat-Mini%20Program-07C160?logo=wechat&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)

一款用于记录日常健身训练的微信小程序，支持运动打卡、连续打卡统计、周目标管理、数据可视化与体重记录。前端采用微信小程序原生框架，后端使用 **FastAPI + SQLite** 提供 RESTful 接口，并提供 **Docker** 一键部署；后端不可用时自动回退到小程序本地缓存，保证离线可用。

> 杭州师范大学《移动项目开发》课程期末作品。

## 功能特性

- **运动打卡**：支持跑步、胸部、背部、腿部、肩部、瑜伽、骑行、游泳、快走共 9 种运动类型；可选择时长、强度（轻松 / 适中 / 高强度）、填写备注，并最多上传 3 张打卡照片。
- **卡路里估算**：按运动类型系数与时长实时估算消耗，提交前即可看到预估值。
- **连续打卡**：自动计算连续打卡天数（streak），首页展示今日状态与累计数据。
- **周目标管理**：可设定每周训练 3～7 天，首页以进度条展示本周完成度，超额时封顶 100%。
- **记录管理**：记录按日期分组展示，支持查看详情、编辑、删除（删除有二次确认）；编辑后自动重算卡路里与连续天数。
- **月历热力图**：记录页顶部月历高亮有打卡的日期，可按日期筛选记录，支持月份切换。
- **数据统计**：周 / 月周期切换，展示打卡天数、运动时长、消耗卡路里、运动类型分布，以及近 7 天运动时长柱状图（纯 CSS 实现，无第三方依赖）。
- **体重记录**：录入 20～300 kg 体重，同一天重复录入自动覆盖，统计页展示最近 5 次记录。
- **成就徽章**：内置 6 个成就（初次打卡、连续 7 天、连续 30 天、累计 10 天、累计 50 天、运动 1000 分钟），解锁时弹出祝贺弹窗。
- **个人中心**：支持微信头像昵称编辑，头像通过 `saveFile` 持久化，重启后不会失效。
- **离线兜底**：请求后端失败时自动读取本地缓存数据并提示，核心流程不中断。

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 小程序前端 | 微信小程序原生框架（WXML / WXSS / JavaScript） |
| 后端框架 | FastAPI、Uvicorn |
| 数据存储 | SQLite（标准库 sqlite3，启动自动建表） |
| 数据校验 | Pydantic（自动驼峰 / 下划线转换） |
| 容器化 | Docker（Python 3.13-slim，数据卷持久化） |
| 云开发 | 微信云函数（Node.js） |

## 目录结构

```
fitness-checkin/
├── miniprogram/                 # 微信小程序前端
│   ├── images/tab/              # tabBar 图标（普通态 + 选中态共 8 张）
│   ├── pages/
│   │   ├── index/               # 打卡首页
│   │   ├── record/              # 打卡记录（月历热力图、编辑删除）
│   │   ├── detail/              # 记录详情
│   │   ├── stats/               # 数据统计（图表、体重）
│   │   ├── profile/             # 个人中心（目标、徽章、资料）
│   │   └── login/               # 登录页（本地用户初始化，未挂载到 tabBar）
│   ├── utils/
│   │   ├── api.js               # 后端接口封装（wx.request）
│   │   ├── request.js           # 本地 mock 实现（离线备用）
│   │   └── util.js              # 日期、卡路里、连续天数、徽章等工具
│   ├── app.js                   # 应用入口，启动时初始化用户
│   ├── app.json                 # 页面路由与 tabBar 配置
│   ├── app.wxss                 # 全局样式
│   └── sitemap.json
├── backend/                     # FastAPI 后端
│   ├── app/
│   │   ├── main.py              # 路由入口与应用配置
│   │   ├── crud.py              # 数据操作、统计与卡路里计算
│   │   ├── database.py          # SQLite 连接、建表脚本
│   │   ├── schemas.py           # Pydantic 请求 / 响应模型
│   │   └── __init__.py
│   ├── Dockerfile
│   ├── .dockerignore
│   └── requirements.txt
├── cloudfunctions/              # 微信云函数（7 个）
├── project.config.json          # 微信开发者工具项目配置
├── project.private.config.json  # 本地编译设置
├── .gitignore
└── README.md
```

## 快速开始

### 1. 本地运行后端

要求 Python 3.10 及以上版本。

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

启动后访问：

- 服务根地址：<http://127.0.0.1:8000>
- Swagger 交互式文档：<http://127.0.0.1:8000/docs>
- ReDoc 文档：<http://127.0.0.1:8000/redoc>

首次启动会自动创建 SQLite 数据库与全部数据表。

### 2. Docker 部署

```powershell
cd backend
docker build -t fitness-checkin-api .
docker run -d --name fitness-api -p 8000:8000 -v fitness-data:/app/data fitness-checkin-api
```

容器内数据库位于 `/app/data/data.db`，通过数据卷 `fitness-data` 持久化，删除容器后数据不丢失。停止与删除：

```powershell
docker stop fitness-api
docker rm fitness-api
```

### 3. 运行小程序

1. 打开**微信开发者工具**，选择「导入项目」，目录选择本仓库根目录。
2. AppID 使用项目配置中的 AppID，或选择测试号。
3. 在「详情 → 本地设置」中勾选**不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**。
4. 确认后端已启动；前端服务地址在 `miniprogram/utils/api.js` 中配置，本地开发默认 `http://127.0.0.1:8000`。
5. 真机调试时，将 `BASE_URL` 改为运行后端电脑的局域网 IP，例如 `http://192.168.1.10:8000`，并保证手机与电脑处于同一网络。
6. 正式上线时，需将 `BASE_URL` 替换为已在小程序后台配置为 request 合法域名的 HTTPS 地址。

## API 接口

所有接口以 JSON 格式交互，字段支持驼峰命名（前端）与下划线命名（后端）自动转换。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 健康检查 |
| POST | `/api/users/init` | 初始化 / 获取用户 |
| GET | `/api/users/{user_id}` | 获取用户信息 |
| PUT | `/api/users/{user_id}` | 更新昵称、头像 |
| GET | `/api/checkins?userId=` | 获取用户全部打卡记录 |
| POST | `/api/checkins` | 新建打卡记录 |
| GET | `/api/checkins/{checkin_id}` | 获取单条打卡记录 |
| PUT | `/api/checkins/{checkin_id}` | 编辑打卡记录 |
| DELETE | `/api/checkins/{checkin_id}` | 删除打卡记录 |
| GET | `/api/stats?userId=&period=` | 统计数据，period 为 `week` 或 `month` |
| GET | `/api/goals/{user_id}` | 获取每周目标 |
| PUT | `/api/goals/{user_id}` | 设置每周目标（3～7 天） |
| GET | `/api/weights?userId=` | 获取体重记录 |
| POST | `/api/weights` | 新增 / 覆盖当日体重 |

## 数据模型

SQLite 共包含 4 张数据表：

- **users**：`user_id`（主键）、昵称、头像、连续打卡天数、累计打卡天数、累计运动时长、创建时间。
- **checkins**：`id`（主键）、`user_id`（外键）、运动类型、时长、强度、卡路里、备注、照片列表（JSON 字符串）、打卡日期、创建时间。
- **goals**：`user_id`（主键）、每周目标天数。
- **weights**：`id`（主键）、`user_id`、体重、记录日期、创建时间。

卡路里按「运动类型每分钟系数 × 时长」计算，各类型系数：跑步 10、胸部 / 背部 8、腿部 9、肩部 7、瑜伽 4、骑行 7、游泳 9、快走 5，未知类型按 6 计算。

## 云函数说明

`cloudfunctions/` 目录提供微信云开发版本的 Node.js 云函数，共 7 个：

- `login`：用户登录与初始化
- `addCheckin`：新增打卡
- `getCheckinList`：获取打卡列表
- `getStats`：统计数据
- `setGoal`：设置每周目标
- `getFeed`、`likePost`：社区动态与点赞（前端暂未接入）

## 开发与提交规范

- 提交信息采用 Conventional Commits 风格，如 `feat:` 新功能、`chore:` 工程配置、`docs:` 文档。
- 提交按功能模块拆分，完整 git 历史可通过 `git log --oneline` 查看。
- `.gitignore` 已忽略虚拟环境、`node_modules/`、本地数据库与日志文件，仓库中不包含运行时依赖与敏感数据。

## 许可证

本项目仅用于课程学习与个人练习，不提供任何明示或暗示的保证。
