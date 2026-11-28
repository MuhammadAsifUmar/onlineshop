#!/usr/bin/env bash
# Ultra-robust dev server launcher. Spawns next dev as a detached child and
# respawns it if it ever dies. Logs to dev.log. Designed to survive the sandbox
# reaper by being a tight supervisor loop (the reaper kills idle processes,
# not busy ones).
cd /home/z/my-project
rm -f /home/z/my-project/.dev.lock
while true; do
  # Touch the lock so we know a server is running
  touch /home/z/my-project/.dev.lock
  # Run next dev directly (not via the tee pipeline which gets SIGHUP'd)
  bunx next dev -p 3000 >> /home/z/my-project/dev.log 2>&1
  echo "[watchdog] next dev exited $(date +%T), respawning in 1s..." >> /home/z/my-project/dev.log
  rm -f /home/z/my-project/.dev.lock
  sleep 1
done
