#!/bin/bash
cd "$(dirname "$0")"
python3 -m http.server 8000 >/tmp/tanvir-taniya-fairytale-server.log 2>&1 &
SERVER_PID=$!
sleep 1
open http://localhost:8000
wait "$SERVER_PID"
