# 留言服务

在 worker 目录使用 Wrangler 4（本地测试版本 4.176.0）。所有操作都在独立的 D1 数据库中进行，不修改旧服务。

## 当前部署

- 页面 https://duckens-y.github.io/doku-denpa/
- 审判接口 https://doku-denpa-wall.duckens-y.workers.dev/api/messages
- 救赎接口 https://doku-denpa-wall.duckens-y.workers.dev/api/life/messages
- 先应用 0002_walls.sql，再部署 Worker 和前端。历史留言默认归审判，读写和删除均按接口区分。
- Worker 和 D1 均名为 `doku-denpa-wall`。首次迁移保留原留言的 `id`，并将其同时写入 `legacy_id`。

更新服务时，在本目录执行 `wrangler d1 migrations apply DB --remote` 和 `wrangler deploy`。仅发布前端时更新 GitHub Pages 的 main 分支即可。再次导入前先核对旧站新增和删除情况。追加导入以 `legacy_id` 去重，新条目的 `id` 由 D1 分配。

## 本地验证

```sh
wrangler d1 migrations apply DB --local
wrangler dev --local --ip 127.0.0.1 --port 8791
```

另开终端，在同一目录执行 `node --test test.mjs`。测试只访问本机。

## 在其他账号首次部署

使用当前 Cloudflare 账号的 Workers Scripts 编辑和 D1 编辑权限。令牌只放在安全设置中。更换账号时先移除原 database_id。已创建数据库时复用目标库的 ID，避免重复创建。首次使用 workers.dev 可能需要在 Cloudflare 控制台选择子域名。

```sh
wrangler d1 create doku-denpa-wall --location apac
```

将返回的 database_id 填入 wrangler.jsonc 中已有的 DB 绑定。确认目标账号和数据库后执行以下命令。

```sh
set -eu
wrangler d1 migrations apply DB --remote
umask 077
snapshot=$(mktemp)
trap 'rm -f "$snapshot"' EXIT
python3 import.py > "$snapshot"
if [ -s "$snapshot" ]; then
  wrangler d1 execute DB --remote --file "$snapshot"
fi
wrangler deploy
```

导入按旧 ID 去重，只补充缺失记录。切换前重新核对来源和新库的留言，特别检查期间的新增和删除。旧页面在刷新前仍会向旧服务提交。

## 上线检查

先从香港测试新域名的 /api/messages，再用网页来源 https://duckens-y.github.io 验证跨域读写和双窗口同步。只删除自己的测试留言。确认通过后修改 index.html 的 endpoint 并发布 GitHub Pages。若需回退，恢复旧地址，保留新库以核对切换期间的留言。

每面墙独立返回最新 100 条未删除留言。沿用原网页的公开删除功能，删除会记录 deleted_at 并隐藏内容，数据库仍保留原文。来源检查不能证明身份。每个边缘位置对每个 IP 每分钟约允许 10 次写操作。前台每 5 秒刷新一次，每个持续打开的页面每小时约发起 720 次读取，需要留意免费额度。
