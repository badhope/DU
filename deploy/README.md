# Augur 部署模板

本目录提供线上实例使用的部署模板，按以下顺序使用：

1. 将仓库构建产物放到 `/opt/augur/app`；
2. 复制 `augur.env.example` 为 `/opt/augur/config/augur.env` 并填入域名、强随机密钥、模型网关信息，权限设为 `600`；
3. 复制 `systemd/augur-web.service` 与 `systemd/augur-agent.service` 到 `/etc/systemd/system/`，执行 `systemctl daemon-reload && systemctl enable --now augur-web augur-agent`；
4. 复制 `nginx/augur.conf.example` 到 `/etc/nginx/sites-available/augur`，替换 `__DOMAIN__`，软链到 `sites-enabled` 后用 certbot 签发证书并重载 Nginx；
5. 验证 `curl http://127.0.0.1:3200/api/health`、`curl http://127.0.0.1:3201/health` 与公网首页。

线上实例还要求 Agent 构建产物位于 `/opt/augur/app/apps/agent/dist/server.mjs`，Web 构建产物位于 `/opt/augur/app/apps/web/.output/`，Node.js 22 运行时位于 `/opt/augur/runtime`。
