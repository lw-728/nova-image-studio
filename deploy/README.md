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
