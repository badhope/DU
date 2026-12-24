# 天机台部署模板

本目录提供线上实例使用的部署模板，按以下顺序使用：

1. 将仓库构建产物放到 `/opt/tianji/app`；
2. 复制 `tianji.env.example` 为 `/opt/tianji/config/tianji.env` 并填入域名、强随机密钥、模型网关信息，权限设为 `600`；
3. 复制 `systemd/tianji-web.service` 与 `systemd/tianji-agent.service` 到 `/etc/systemd/system/`，执行 `systemctl daemon-reload && systemctl enable --now tianji-web tianji-agent`；
4. 复制 `nginx/tianji.conf.example` 到 `/etc/nginx/sites-available/tianji`，替换 `__DOMAIN__`，软链到 `sites-enabled` 后用 certbot 签发证书并重载 Nginx；
5. 验证 `curl http://127.0.0.1:3200/api/health`、`curl http://127.0.0.1:3201/health` 与公网首页。

线上实例还要求 Agent 构建产物位于 `/opt/tianji/app/apps/agent/dist/server.mjs`，Web 构建产物位于 `/opt/tianji/app/apps/web/.output/`，Node.js 22 运行时位于 `/opt/tianji/runtime`。
