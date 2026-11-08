#!/bin/sh
# Wdrożenie Study na Hetzner: brama jakości → wysyłka kodu → backup → build obrazu z tagiem commita
# → start → healthcheck → w razie błędu powrót do poprzedniego obrazu.
# Użycie (z katalogu repo): sh deploy/deploy.sh
set -eu
HOST=root@157.180.18.130
DIR=/opt/study
REV=$(git rev-parse --short HEAD)

if [ -n "$(git status --porcelain)" ]; then
  echo "Najpierw zacommituj zmiany (wdrażamy konkretny commit)." >&2
  exit 1
fi
npm run check

# Wykluczone foldery nie są też kasowane na serwerze (--delete nie rusza wykluczeń): materiały źródłowe
# spoza gita (logosy/, Prezki/) zostają, nawet gdy wdrażamy z worktree, w którym ich nie ma.
# --chmod: pliki czytelne dla użytkownika kontenera (node), niezależnie od uprawnień lokalnych.
rsync -az --delete-after --chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r \
  --exclude='.git' --exclude='node_modules' --exclude='.next' --exclude='.env*' --exclude='.claude' \
  --exclude='.pgdata' --exclude='scripts/.venv' --exclude='__pycache__' --exclude='.DS_Store' \
  --exclude='tsconfig.tsbuildinfo' --include='/public/materialy/**.csv' --exclude='*.[cC][sS][vV]' --exclude='rozwiazania' \
  --exclude='/logosy' --exclude='/Prezki' --exclude='/.vitest' \
  ./ "$HOST:$DIR/"

ssh "$HOST" REV="$REV" DIR="$DIR" 'sh -s' <<'REMOTE'
set -eu
cd "$DIR"
df -h / | tail -1
/opt/study/deploy/backup.sh
PREV=$(docker inspect --format '{{.Image}}' study-app 2>/dev/null || true)
docker compose build --build-arg NEXT_DEPLOYMENT_ID="$REV" app
docker tag study-app:latest "study-app:$REV"
docker compose up -d
for i in $(seq 1 30); do
  STATUS=$(docker inspect --format '{{.State.Health.Status}}' study-app 2>/dev/null || echo starting)
  [ "$STATUS" = healthy ] && break
  sleep 2
done
if [ "$STATUS" != healthy ]; then
  echo "Healthcheck nie przeszedł ($STATUS) — wracam do poprzedniego obrazu." >&2
  docker logs --tail 40 study-app >&2 || true
  if [ -n "$PREV" ]; then
    docker tag "$PREV" study-app:latest
    docker compose up -d --no-build
  fi
  exit 1
fi
# Zostawiamy bieżący i poprzedni tag Study; starsze obrazy Study usuwamy (tylko własne).
docker images study-app --format '{{.Tag}} {{.ID}}' | grep -v '^latest ' | tail -n +3 | awk '{print $2}' | xargs -r docker rmi 2>/dev/null || true
echo "Wdrożono $REV"; df -h / | tail -1
REMOTE
