#!/usr/bin/env bash
# Keep-alive wrapper: restarts `next dev` if it ever exits, so the preview
# gateway always has an upstream. Logs to dev.log. Fully detached via setsid.
cd /home/z/my-project
while true; do
  bunx next dev -p 3000 >> /home/z/my-project/dev.log 2>&1
  echo "[keep-alive] next dev exited $(date +%T), restarting in 2s..." >> /home/z/my-project/dev.log
  sleep 2
done
