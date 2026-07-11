#!/bin/zsh
set -o pipefail

cd /Users/lori/Documents/luobin.hu

log_file="/Users/lori/Documents/luobin.hu/deploy-output.log"

{
  echo "== Cloudflare Pages publish started: $(date) =="
  echo
  npm run cf:whoami
  echo
  npm run build
  echo
  npm run cf:create || echo "Pages project may already exist; continuing to deploy."
  echo
  npm run deploy
  echo
  echo "== Cloudflare Pages publish finished: $(date) =="
} 2>&1 | tee "$log_file"

echo
echo "Log saved to $log_file"
echo "Press any key to close this window."
read -k 1
