# 天机台部署模板

本目录提供线上实例使用的部署模板，按以下顺序使用：

1. 将仓库构建产物放到 `/opt/tianjitai/app`；
2. 复制 `tianjitai.env.example` 为 `/opt/tianjitai/config/tianjitai.env` 并填入域名、强随机密钥、模型网关信息，权限设为 `600`；
3. 复制 `systemd/tianjitai-web.service` 与 `systemd/tianjitai-agent.service` 到 `/etc/systemd/system/`，执行 `systemctl daemon-reload && systemctl enable --now tianjitai-web tianjitai-agent`；
4. 复制 `nginx/tianjitai.conf.example` 到 `/etc/nginx/sites-available/tianjitai`，替换 `__DOMAIN__`，软链到 `sites-enabled` 后用 certbot 签发证书并重载 Nginx；
5. 验证 `curl http://127.0.0.1:3200/api/health`、`curl http://127.0.0.1:3201/health` 与公网首页。

线上实例还要求 Agent 构建产物位于 `/opt/tianjitai/app/apps/agent/dist/server.mjs`，Web 构建产物位于 `/opt/tianjitai/app/apps/web/.output/`，Node.js 22 运行时位于 `/opt/tianjitai/runtime`。
