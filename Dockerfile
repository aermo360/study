# Wieloetapowy build Study (Next.js standalone).
FROM node:24-bookworm-slim AS base
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Wersja wdrożenia (commit): przy niezgodności klient przeładowuje stronę zamiast wołać nieistniejące akcje.
ARG NEXT_DEPLOYMENT_ID
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Prezentacje czytane z dysku w runtime (lib/decks.ts).
COPY --from=build /app/content ./content
# Migracje uruchamiane przy starcie (instrumentation.ts, RUN_MIGRATIONS=true).
COPY --from=build /app/migrations ./migrations
# Cache obrazków next/image zapisuje się w trakcie pracy: katalog musi należeć do użytkownika node.
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]
