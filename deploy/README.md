# aikun 网关部署（studio.aikun.chat）

部署位置：网关机 `69.165.75.6`，宿主机目录 `/opt/nova-image-studio`，容器 `nova-image-studio`，监听 `127.0.0.1:8765`，nginx 经 `studio.aikun.chat` 反代。

## 与上游仓库的差异

- `plugins/aikun/manifest.json`：内置供应商插件（ID `aikun`），Base URL 锁定 `https://api.aikun.chat`，预置 `gpt-image-2 / 2.5 / 2.6 / 2.6-flare / 2.6-sunburst` 与 `gpt-5.6-sol ~ gpt-6.2-sol` 文本模型。
- `deploy/studio.aikun.chat.env.example`：线上 `.env` 模板（PORT=8765、公网地址、并发/限流/提示词广场配置）。
- `deploy/studio.aikun.chat.nginx.conf`：`studio.aikun.chat` 站点配置（含 gzip 与静态资源长缓存）。

## 首次部署 / 迁移

```bash
git clone <this repo> /opt/nova-image-studio
cd /opt/nova-image-studio
cp deploy/studio.aikun.chat.env.example .env          # 按需改 PROMPT_GALLERY_PASSWORD
cp backend/blacklist.json blacklist.json
cp backend/prompts.json prompts.json
mkdir -p data
docker compose pull            # 或自建镜像：docker build -t tianjiangqiji/nova-image-studio:latest .
docker compose up -d
cp deploy/studio.aikun.chat.nginx.conf /etc/nginx/sites-available/studio.aikun.chat
ln -sf /etc/nginx/sites-available/studio.aikun.chat /etc/nginx/sites-enabled/studio.aikun.chat
nginx -t && systemctl reload nginx
```

## 更新

```bash
git pull
docker compose up -d --build --force-recreate   # 改过后端/前端源码时重新 build
```

## 运行时数据（不进仓库，备份这些即可）

- `data/nova-tasks.sqlite`（含 `-wal`/`-shm`）：任务记录，默认 12 小时 TTL
- `data/nova-images/`：生成的图片，默认 12 小时自动清理
- `.env`、`blacklist.json`、`prompts.json`：部署配置
- 用户侧 API Key / 模型配置 / 历史记录保存在浏览器 localStorage / IndexedDB，不在服务器
## 本地定制（相对上游）

- **仅保留新版工作台**：`frontend/src/components/workspace/WorkspaceApp.tsx` 直接渲染新版工作台，移除首次访问的版本选择弹窗；`SettingsModal.tsx` 移除新版/经典版切换按钮。经典版组件文件保留但已不可达（不删除以减少与上游合并冲突）。
- **移除设置内赞助信息**：`SettingsModal.tsx` 删除关于页赞助商区块与模型配置顶部中转站推荐链接；`SpaceNavigation.tsx` 删除顶部「赞助与支持」爱心按钮；`plugins/aikun/manifest.json` 删除 `sponsor` 字段。
- **Logo**：使用原项目 `lw-728/image-studio` 的 mascot 替换 `frontend/public/{favicon.png,icon-192.png,icon-512.png,icon-maskable-512.png}` 与 `frontend/src/app/favicon.png`。
- 以上改动集中在 4 个源码文件 + 5 个图标文件，未改动上游核心逻辑，方便后续 `git fetch upstream && git merge upstream/main`。

### 重新构建镜像（改源码后必须执行）

```bash
cd /opt/nova-image-studio
docker build -t tianjiangqiji/nova-image-studio:latest .
docker compose up -d --force-recreate
```

## 图片直传上游 URL（不走服务器落盘/转发）

- `.env` 开启 `NOVA_PASSTHROUGH_IMAGE_URLS=true`：上游返回 `url` 时，任务结果直接保留上游 CDN 绝对地址，不再下载到本机磁盘、不再由本机转发；浏览器 `<img>` 直连上游渲染。
- 若上游返回 `b64_json`（没有 URL），仍按原逻辑落盘到 `data/nova-images/`（12 小时 TTL）。
- 前端 `frontend/src/lib/workspace-task-service.ts`：`URL:https://...` 结果不再自动塞进 IndexedDB，避免生成即触发整图下载。
- 需要“读取图片字节”的操作（下载、复制、画布、GIF、Agent 参考图、手工缓存到本地）由 `frontend/src/lib/media-proxy.ts` 改走同源 `/media-proxy`，nginx 只允许 `*.ai728.cloud` 与 `api.aikun.chat`，并缓存 14 天 / 上限 512MB（`/var/cache/nginx/media_proxy`）。
- 普通展示不经过 `/media-proxy`，因此不消耗本机出口流量与磁盘；上游链接若过期，浏览器本地缓存/已点“重新下载”的 IndexedDB 副本仍可显示。
- 用户配置其它生图渠道且上游返回 URL 时：展示同样直连；需要读字节时，非白名单的外部地址自动改走 Node 通用代理 `/api/nova/media-proxy?url=...`（仅允许公网 http/https、DNS 校验拒绝内网/回环/元数据地址、仅图片、上限 60MB），不要求渠道域名进白名单。
- 新增的环境变量：`NOVA_PASSTHROUGH_IMAGE_URLS`（布尔，默认 `false`，默认行为与上游一致）。
