#!/bin/sh
# Codzienny backup bazy Study (cron: /etc/cron.d/study-backup). Rotacja: 14 dni, tylko własne pliki.
set -eu
umask 077
DIR=/root/backups/study
mkdir -p "$DIR"
chmod 700 "$DIR"
FILE="$DIR/study-$(date -u +%Y%m%d-%H%M).sql.gz"
docker exec study-db pg_dump -U study -d study --no-owner | gzip > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"
find "$DIR" -maxdepth 1 -name 'study-*.sql.gz' -mtime +14 -delete
echo "$(date -u +%FT%TZ) backup OK: $FILE ($(du -h "$FILE" | cut -f1))"
