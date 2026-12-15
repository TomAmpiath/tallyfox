#!/bin/bash
set -euo pipefail
[[ "${!#}" == "--app=http://127.0.0.1:47831/" ]]
html=$(curl -fsS http://127.0.0.1:47831/)
[[ "$html" == *'id="app"'* ]]
