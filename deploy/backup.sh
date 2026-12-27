#!/bin/sh
# Codzienny backup bazy Study (cron: /etc/cron.d/study-backup). Rotacja: 14 dni, tylko własne pliki.
# Kopia poza serwer: gdy jest /etc/study-backup.conf (OFFSITE_TARGET, OFFSITE_KEY), plik zaszyfrowany kluczem
# publicznym deploy/backup-key.pub.asc idzie na SEO-2. Klucz prywatny jest tylko u właściciela (README, „Kopie bazy”).
# Kod wyjścia: 0 = kopia lokalna jest (błąd wysyłki zgłasza Telegram i log), 1 = kopii nie ma.
set -eu
umask 077
DIR=${STUDY_BACKUP_DIR:-/root/backups/study}
CONF=${STUDY_BACKUP_CONF:-/etc/study-backup.conf}
HERE=$(cd "$(dirname "$0")" && pwd)
OFFSITE_TARGET=
OFFSITE_KEY=
[ -r "$CONF" ] && . "$CONF"

alert() {
  echo "$(date -u +%FT%TZ) BŁĄD: $1" >&2
  # Te same ustawienia Telegrama co alert dysku; token nie trafia do logu.
  [ -r /etc/disk-alert/config.env ] && . /etc/disk-alert/config.env
  [ -n "${TELEGRAM_BOT_TOKEN:-}" ] && [ -n "${TELEGRAM_CHAT_ID:-}" ] || return 0
  curl -s -m 15 -o /dev/null "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" --data-urlencode "text=🔴 Study: $1" || true
}

mkdir -p "$DIR"
chmod 700 "$DIR"
FILE="$DIR/study-$(date -u +%Y%m%d-%H%M).sql.gz"
trap 'rm -f "$FILE.tmp" "$FILE.gpg"' EXIT
# W zwykłym sh błąd pg_dump przed potokiem ginie, więc sprawdzamy, czy zrzut ma zakończenie.
docker exec study-db pg_dump -U study -d study --no-owner | gzip > "$FILE.tmp" || true
if ! gzip -dc "$FILE.tmp" 2>/dev/null | tail -n 20 | grep -q 'PostgreSQL database dump complete'; then
  alert "kopia bazy nie powstała albo jest ucięta."
  exit 1
fi
mv "$FILE.tmp" "$FILE"
find "$DIR" -maxdepth 1 -name 'study-*.sql.gz' -mtime +14 -delete
echo "$(date -u +%FT%TZ) backup OK: $FILE ($(du -h "$FILE" | cut -f1))"

[ -n "$OFFSITE_TARGET" ] || exit 0
if gpg --batch --quiet --recipient-file "$HERE/backup-key.pub.asc" --output "$FILE.gpg" --encrypt "$FILE" &&
  rsync -a -e "ssh -i $OFFSITE_KEY -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20" "$FILE.gpg" "$OFFSITE_TARGET"; then
  echo "$(date -u +%FT%TZ) wysłane poza serwer: $(basename "$FILE").gpg"
else
  alert "kopia lokalna jest, ale wysyłka na SEO-2 się nie udała."
fi
