import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { PlayState as AbPlayState } from "../lib/abtest/model";
import type { PlayState as ClarityPlayState } from "../lib/clarity/model";
import type { Campaign, Decision, Grade } from "../lib/ads/model";
import type { AutoDoc, AutoVersion } from "../lib/auto/model";
import type { ContentDoc } from "../lib/content/model";
import type { GtmDoc, GtmVersion } from "../lib/gtm/model";
import type { Answers as TestAnswers, Overrides as TestOverrides, Question as TestQuestion } from "../lib/tests/model";

/** Wszystkie znaczniki czasu w UTC (timestamptz). Konwersja na Europe/Warsaw tylko w UI. */
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/**
 * Konta prowadzących. `owner` = właściciel aplikacji (prezentacje, gry, symulator); `member` = osobne,
 * „czyste” konto: widzi tylko własne przedmioty, grupy, zajęcia i stawki. Konto właściciela (id 1)
 * synchronizuje się przy starcie z ADMIN_EMAIL / ADMIN_PASSWORD_HASH (lib/migrate.ts).
 */
export const userRole = pgEnum("user_role", ["owner", "member"]);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull().default(""),
    passwordHash: text("password_hash"),
    role: userRole("role").notNull().default("member"),
    isActive: boolean("is_active").notNull().default(true),
    // Konto „member” z dostępem do gier i symulatora (właściciel ma go zawsze).
    canGames: boolean("can_games").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(sql`lower(${t.email})`)],
);

/** Właściciel rekordu. Tematy i zajęcia dziedziczą go przez przedmiot i grupę. */
const ownerId = () =>
  integer("owner_id")
    .notNull()
    .references(() => users.id);

export const universities = pgTable("universities", {
  code: text("code").primaryKey(), // wsb | dsw | pwr, zgodne z lib/universities.ts
  name: text("name").notNull(),
});

/** Historia stawek: obowiązuje najnowsza z valid_from <= data zajęć. Kwoty w groszach. */
export const rates = pgTable(
  "rates",
  {
    id: serial("id").primaryKey(),
    ownerId: ownerId(),
    universityCode: text("university_code")
      .notNull()
      .references(() => universities.code),
    rateGrosze: integer("rate_grosze").notNull(),
    validFrom: date("valid_from", { mode: "string" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("rates_owner_university_valid_from_idx").on(t.ownerId, t.universityCode, t.validFrom),
    check("rates_positive", sql`${t.rateGrosze} > 0`),
  ],
);

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  ownerId: ownerId(),
  name: text("name").notNull(),
  // Uczelnia, na której prowadzony jest przedmiot (wybór przedmiotu przy otwieraniu prezentacji).
  universityCode: text("university_code").references(() => universities.code),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

export const topics = pgTable(
  "topics",
  {
    id: serial("id").primaryKey(),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    deckSlug: text("deck_slug"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("topics_course_idx").on(t.courseId, t.position)],
);

export const groups = pgTable(
  "groups",
  {
    id: serial("id").primaryKey(),
    ownerId: ownerId(),
    universityCode: text("university_code")
      .notNull()
      .references(() => universities.code),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id),
    name: text("name").notNull(),
    semester: text("semester").notNull(), // np. 2026/27 Z
    mode: text("mode").notNull().default("stacjonarne"),
    shareId: text("share_id").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("groups_share_id_idx").on(t.shareId)],
);

export const sessionStatus = pgEnum("session_status", ["planned", "done", "cancelled"]);

/** Zajęcia. `hours` = godziny dydaktyczne (45 min), jednostka rozliczeniowa uczelni. */
export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => groups.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    hours: integer("hours").notNull(),
    room: text("room"),
    topicId: integer("topic_id").references(() => topics.id),
    status: sessionStatus("status").notNull().default("planned"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    // Jedne zajęcia grupy o danej godzinie — chroni import planu przed duplikatami.
    uniqueIndex("sessions_group_starts_uq").on(t.groupId, t.startsAt),
    check("sessions_hours_positive", sql`${t.hours} > 0`),
  ],
);

// ---- Gra „Bitwa o <body>” ------------------------------------------------------
// Treść zadań jest w kodzie (lib/game/tasks), w bazie tylko sesje, drużyny, gracze i ich odpowiedzi.

export const gameStatus = pgEnum("game_status", ["lobby", "running", "paused", "finished"]);
export const gameAnswerStatus = pgEnum("game_answer_status", ["open", "solved", "failed"]);

export const gameSessions = pgTable(
  "game_sessions",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull(), // 4 litery do dołączenia, unikalne
    title: text("title").notNull(),
    // Konto prowadzącego, który założył grę; każdy widzi tylko swoje gry.
    ownerId: integer("owner_id")
      .notNull()
      .references(() => users.id),
    // Która gra (paczka treści): html = „Bitwa o <body>”, seo = „Bitwa o TOP 1”, ads = „Symulator kampanii”.
    game: text("game").notNull().default("html"),
    chatEnabled: boolean("chat_enabled").notNull().default(true),
    groupId: integer("group_id").references(() => groups.id),
    status: gameStatus("status").notNull().default("lobby"),
    durationMin: integer("duration_min").notNull().default(90),
    maxTeamSize: integer("max_team_size").notNull().default(4),
    // Drużyny: fixed = tylko prowadzący je zakłada, open = studenci mogą zakładać własne (do maxTeams).
    teamMode: text("team_mode").notNull().default("fixed"),
    maxTeams: integer("max_teams").notNull().default(8),
    cardsEnabled: boolean("cards_enabled").notNull().default(true),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    // Pauza: ile sekund zostało w chwili zatrzymania (endsAt jest wtedy nieaktualne).
    pausedRemainingS: integer("paused_remaining_s"),
    // Dane studentów usunięte po pół roku (lib/retention.ts); wyniki zostają bez nicków.
    anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("game_sessions_code_idx").on(t.code),
    index("game_sessions_owner_idx").on(t.ownerId),
    // 0 = bez limitu czasu (lib/game/clock.ts).
    check("game_sessions_duration", sql`${t.durationMin} = 0 OR ${t.durationMin} BETWEEN 5 AND 720`),
    check("game_sessions_team_size", sql`${t.maxTeamSize} BETWEEN 1 AND 12`),
    check("game_sessions_game", sql`${t.game} IN ('html', 'seo', 'ads', 'agencje', 'gtm', 'auto', 'content', 'abtest', 'clarity')`),
    check("game_sessions_team_mode", sql`${t.teamMode} IN ('fixed', 'open')`),
    check("game_sessions_max_teams", sql`${t.maxTeams} BETWEEN 1 AND 12`),
  ],
);

export const gameTeams = pgTable(
  "game_teams",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    emoji: text("emoji").notNull(),
    position: integer("position").notNull(),
    // Tarcza (karta `display: none`) blokuje następną kartę zagraną na drużynę.
    shielded: boolean("shielded").notNull().default(false),
    lastHitAt: timestamp("last_hit_at", { withTimezone: true }),
    // Założona przez studenta: znika, gdy w lobby zostanie pusta.
    selfMade: boolean("self_made").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("game_teams_session_idx").on(t.sessionId, t.position)],
);

export const gamePlayers = pgTable(
  "game_players",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    teamId: integer("team_id")
      .notNull()
      .references(() => gameTeams.id, { onDelete: "cascade" }),
    nickname: text("nickname").notNull(),
    emoji: text("emoji").notNull(),
    tokenHash: text("token_hash").notNull(),
    pinHash: text("pin_hash").notNull(),
    // Karta `!important`: podwójne punkty za następne ukończone zadanie.
    boostPending: boolean("boost_pending").notNull().default(false),
    kicked: boolean("kicked").notNull().default(false),
    // Wyciszony przez prowadzącego: nie pisze na czacie (gra dalej normalnie).
    muted: boolean("muted").notNull().default(false),
    // Język gracza (pl, uk, ru): interfejs i treść zadań w grach, które mają tłumaczenia.
    lang: text("lang").notNull().default("pl"),
    createdAt: createdAt(),
  },
  (t) => [
    check("game_players_lang", sql`${t.lang} IN ('pl', 'uk', 'ru')`),
    uniqueIndex("game_players_nick_idx").on(t.sessionId, sql`lower(${t.nickname})`),
    index("game_players_team_idx").on(t.teamId),
  ],
);

export const gameAnswers = pgTable(
  "game_answers",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    taskId: text("task_id").notNull(),
    status: gameAnswerStatus("status").notNull().default("open"),
    isRematch: boolean("is_rematch").notNull().default(false),
    // Rewanż pojawia się, gdy gracz ukończy w świecie tyle zadań (2–4 zadania po błędzie).
    dueAfter: integer("due_after"),
    attempts: integer("attempts").notNull().default(0),
    hintsUsed: integer("hints_used").notNull().default(0),
    solutionShown: boolean("solution_shown").notNull().default(false),
    points: integer("points").notNull().default(0),
    // Swipe: ile stwierdzeń dobrze (np. 6 z 8), do podsumowania.
    score: integer("score"),
    lastCode: text("last_code"),
    skippedAt: timestamp("skipped_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("game_answers_player_task_idx").on(t.playerId, t.taskId),
    check("game_answers_hints", sql`${t.hintsUsed} BETWEEN 0 AND 2`),
  ],
);

export const gameCardKind = pgEnum("game_card_kind", ["important", "comic", "y1999", "reverse", "cookies", "shield"]);

export const gameCards = pgTable(
  "game_cards",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id")
      .notNull()
      .references(() => gameTeams.id, { onDelete: "cascade" }),
    kind: gameCardKind("kind").notNull(),
    earnedBy: integer("earned_by").references(() => gamePlayers.id, { onDelete: "set null" }),
    earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow(),
    playedBy: integer("played_by").references(() => gamePlayers.id, { onDelete: "set null" }),
    playedAt: timestamp("played_at", { withTimezone: true }),
    targetTeamId: integer("target_team_id").references(() => gameTeams.id, { onDelete: "set null" }),
    effectUntil: timestamp("effect_until", { withTimezone: true }),
    // Zablokowana tarczą rywali: zagrana, ale bez efektu.
    blocked: boolean("blocked").notNull().default(false),
  },
  (t) => [index("game_cards_team_idx").on(t.teamId)],
);

/** Feed zdarzeń na rzutnik i u graczy. `teamOnly`: widzi tylko drużyna (np. prośba o pomoc). */
export const gameEvents = pgTable(
  "game_events",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    teamId: integer("team_id").references(() => gameTeams.id, { onDelete: "cascade" }),
    playerId: integer("player_id").references(() => gamePlayers.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    teamOnly: boolean("team_only").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("game_events_session_idx").on(t.sessionId, t.id), index("game_events_player_idx").on(t.playerId)],
);

/**
 * Czat gry. `teamId` = kanał drużyny, null = kanał „Wszyscy”. `text` jest zapisany już po cenzurze
 * (lib/game/censor.ts), `censored` mówi, że coś zamieniono. `hidden`: ukryta przez prowadzącego.
 */
export const gameMessages = pgTable(
  "game_messages",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    teamId: integer("team_id").references(() => gameTeams.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    censored: boolean("censored").notNull().default(false),
    hidden: boolean("hidden").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("game_messages_session_idx").on(t.sessionId, t.id), index("game_messages_player_idx").on(t.playerId), check("game_messages_len", sql`char_length(${t.text}) BETWEEN 1 AND 400`)],
);

// ── Symulator kampanii (paczka „ads”) ────────────────────────────────────────

/** Ustawienia symulatora w sesji: scenariusze, tempo i dzień symulacji (rundy optymalizacji). */
export const adSessionConfig = pgTable(
  "ad_session_config",
  {
    sessionId: integer("session_id")
      .primaryKey()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    // Id scenariuszy z lib/ads/scenarios w kolejności na liście ucznia.
    scenarios: text("scenarios").array().notNull().default(sql`'{}'::text[]`),
    // self = uczeń sam przechodzi do kolejnych dni, lecturer = dni przewija prowadzący.
    pacing: text("pacing").notNull().default("lecturer"),
    simDay: integer("sim_day").notNull().default(0),
    // Podbijane przy każdej zmianie prowadzącego: klienci odświeżają wtedy wyniki.
    rev: integer("rev").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("ad_session_config_pacing", sql`${t.pacing} IN ('self', 'lecturer')`),
    check("ad_session_config_day", sql`${t.simDay} BETWEEN 0 AND 30`),
  ],
);

/** Kampania ucznia w jednym scenariuszu: szkic (autozapis), opublikowana wersja i ocena. */
export const adCampaigns = pgTable(
  "ad_campaigns",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").notNull(),
    platform: text("platform").notNull(),
    draft: jsonb("draft").$type<Campaign>().notNull(),
    // Optymistyczna blokada autozapisu: zapis z nieaktualną rewizją jest odrzucany.
    revision: integer("revision").notNull().default(0),
    published: jsonb("published").$type<Campaign>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    publishes: integer("publishes").notNull().default(0),
    grade: jsonb("grade").$type<Grade>(),
    // Dzień symulacji przy tempie „self” (przy „lecturer” liczy się ad_session_config.sim_day).
    day: integer("day").notNull().default(0),
    // „Wojna agencji”: kampania należy do zlecenia drużyny; edytuje ją naraz jedna osoba („stery”).
    contractId: integer("contract_id").references((): AnyPgColumn => agencyContracts.id, { onDelete: "cascade" }),
    holderPlayerId: integer("holder_player_id").references(() => gamePlayers.id, { onDelete: "set null" }),
    holderSeenAt: timestamp("holder_seen_at", { withTimezone: true }),
    // Wydarzenie rynkowe aktywne przy publikacji (lib/ads/market-events.ts): wyniki liczą się z nim i potem.
    marketEvent: text("market_event"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Tylko kampanie spoza zleceń: po zmianie drużyny ta sama osoba może wziąć tego samego klienta drugi raz.
    uniqueIndex("ad_campaigns_player_scenario_idx").on(t.playerId, t.scenarioId).where(sql`${t.contractId} is null`),
    uniqueIndex("ad_campaigns_contract_scenario_idx").on(t.contractId, t.scenarioId),
    index("ad_campaigns_session_idx").on(t.sessionId),
    check("ad_campaigns_platform", sql`${t.platform} IN ('meta', 'tiktok', 'google', 'reddit', 'linkedin')`),
    check("ad_campaigns_day", sql`${t.day} BETWEEN 0 AND 30`),
  ],
);

/** Decyzje w rundach optymalizacji: tylko dopisywane (historia jest częścią oceny). */
export const adDecisions = pgTable(
  "ad_decisions",
  {
    id: serial("id").primaryKey(),
    campaignId: integer("campaign_id")
      .notNull()
      .references(() => adCampaigns.id, { onDelete: "cascade" }),
    day: integer("day").notNull(),
    payload: jsonb("payload").$type<Decision>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ad_decisions_campaign_idx").on(t.campaignId, t.day)],
);

// ── „Wojna agencji” (paczka „agencje”) ──────────────────────────────────────

/** Stan gry agencji w sesji: przyspieszona runda i wybrane wydarzenie kryzysu (reszta wynika z zegara). */
export const agencyState = pgTable(
  "agency_state",
  {
    sessionId: integer("session_id")
      .primaryKey()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    forcedRound: integer("forced_round"),
    crisisEvent: text("crisis_event"),
    // Limity przetargu (prowadzący zmienia je na żywo): agencje na klienta i otwarte zlecenia na agencję.
    maxPerClient: integer("max_per_client").notNull().default(2),
    maxActive: integer("max_active").notNull().default(2),
    // Podbijane przy zmianie prowadzącego: klienci odświeżają widok.
    rev: integer("rev").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("agency_state_round", sql`${t.forcedRound} IS NULL OR ${t.forcedRound} BETWEEN 1 AND 4`),
    check("agency_state_per_client", sql`${t.maxPerClient} BETWEEN 1 AND 8`),
    check("agency_state_active", sql`${t.maxActive} BETWEEN 1 AND 4`),
  ],
);

/** Zlecenie agencji (drużyny) od klienta z mapy; wynik liczony przy publikacji kampanii. */
export const agencyContracts = pgTable(
  "agency_contracts",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    teamId: integer("team_id")
      .notNull()
      .references(() => gameTeams.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull(),
    status: text("status").notNull().default("active"),
    fee: integer("fee").notNull(),
    earned: integer("earned").notNull().default(0),
    pct: integer("pct"),
    profit: integer("profit").notNull().default(0),
    rejected: integer("rejected").notNull().default(0),
    // Finał: podział budżetu między platformy (ułamki).
    split: jsonb("split").$type<{ meta: number; tiktok: number; google: number }>(),
    // Usługa „Druga szansa”: następna publikacja bez kary.
    retryReady: boolean("retry_ready").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("agency_contracts_team_client_idx").on(t.teamId, t.clientId),
    index("agency_contracts_session_idx").on(t.sessionId),
    check("agency_contracts_status", sql`${t.status} IN ('active', 'published', 'dropped')`),
    check("agency_contracts_fee", sql`${t.fee} BETWEEN 0 AND 100000`),
  ],
);

/** Kupione usługi agencji (koszt odejmowany od gotówki). */
export const agencyPurchases = pgTable(
  "agency_purchases",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    teamId: integer("team_id")
      .notNull()
      .references(() => gameTeams.id, { onDelete: "cascade" }),
    contractId: integer("contract_id").references(() => agencyContracts.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    cost: integer("cost").notNull(),
    // Wynik usługi (np. podpowiedź stratega), żeby drużyna mogła do niego wrócić.
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("agency_purchases_team_idx").on(t.teamId), index("agency_purchases_contract_idx").on(t.contractId), check("agency_purchases_kind", sql`${t.kind} IN ('strategist', 'retry', 'research')`)],
);

/** Symulator Menedżera tagów (paczka „gtm”): obszar roboczy ucznia w scenariuszu, z wersjami i oceną ostatniej publikacji. */
export const gtmWorkspaces = pgTable(
  "gtm_workspaces",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").notNull(),
    draft: jsonb("draft").$type<GtmDoc>().notNull(),
    // Optymistyczna blokada autozapisu, jak w ad_campaigns.
    revision: integer("revision").notNull().default(0),
    // Opublikowane wersje (ostatnia = aktywna), najwyżej 20 ostatnich.
    versions: jsonb("versions").$type<GtmVersion[]>().notNull().default(sql`'[]'::jsonb`),
    publishes: integer("publishes").notNull().default(0),
    grade: jsonb("grade").$type<Grade>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("gtm_workspaces_player_scenario_idx").on(t.playerId, t.scenarioId), index("gtm_workspaces_session_idx").on(t.sessionId)],
);

/** Scenariusze GTM w sesji (presety z lib/gtm/scenarios/registry.ts). */
export const gtmSessionConfig = pgTable("gtm_session_config", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  scenarios: text("scenarios").array().notNull().default(sql`'{}'::text[]`),
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Symulator automatyzacji z AI (paczka „auto”): obszar roboczy ucznia w zadaniu, z wersjami i oceną ostatniego włączenia. */
export const autoWorkspaces = pgTable(
  "auto_workspaces",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").notNull(),
    draft: jsonb("draft").$type<AutoDoc>().notNull(),
    // Optymistyczna blokada autozapisu, jak w gtm_workspaces.
    revision: integer("revision").notNull().default(0),
    // Włączone wersje scenariusza (ostatnia = aktywna), najwyżej 10 ostatnich.
    versions: jsonb("versions").$type<AutoVersion[]>().notNull().default(sql`'[]'::jsonb`),
    publishes: integer("publishes").notNull().default(0),
    grade: jsonb("grade").$type<Grade>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("auto_workspaces_player_scenario_idx").on(t.playerId, t.scenarioId), index("auto_workspaces_session_idx").on(t.sessionId)],
);

/** Zadania automatyzacji w sesji (presety z lib/auto/scenarios/registry.ts). */
export const autoSessionConfig = pgTable("auto_session_config", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  scenarios: text("scenarios").array().notNull().default(sql`'{}'::text[]`),
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** „Wyścig wariantów” (paczka „abtest”): przebieg rundy ucznia (typ, dzień testu, decyzja, odpowiedzi, wynik). */
export const abtestPlays = pgTable(
  "abtest_plays",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    roundId: text("round_id").notNull(),
    state: jsonb("state").$type<AbPlayState>().notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("abtest_plays_player_round_idx").on(t.playerId, t.roundId), index("abtest_plays_session_idx").on(t.sessionId)],
);

/** Rundy „Wyścigu wariantów” w sesji: kolejność, ile jest odblokowanych i czy prowadzący pokazał już prawdę na rzutniku. */
export const abtestSessionConfig = pgTable("abtest_session_config", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  rounds: text("rounds").array().notNull().default(sql`'{}'::text[]`),
  unlocked: integer("unlocked").notNull().default(1),
  // Runda, której prawdę prowadzący odsłonił na rzutniku (null = żadna).
  revealed: text("revealed"),
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** „Detektyw z mapą cieplną” (paczka „clarity”): przebieg rundy ucznia (krok, diagnoza, hipoteza, zmiana, wynik testu). */
export const clarityPlays = pgTable(
  "clarity_plays",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    roundId: text("round_id").notNull(),
    state: jsonb("state").$type<ClarityPlayState>().notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("clarity_plays_player_round_idx").on(t.playerId, t.roundId), index("clarity_plays_session_idx").on(t.sessionId)],
);

/** Rundy „Detektywa z mapą cieplną” w sesji: kolejność, ile jest odblokowanych i którą rundę prowadzący odsłonił na rzutniku. */
export const claritySessionConfig = pgTable("clarity_session_config", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  rounds: text("rounds").array().notNull().default(sql`'{}'::text[]`),
  unlocked: integer("unlocked").notNull().default(1),
  // Runda, której omówienie prowadzący odsłonił na rzutniku (null = ranking).
  revealed: text("revealed"),
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Oddana wersja pracy w symulatorze SEO i treści (ostatnia = oceniona). */
export type ContentVersion = { n: number; name: string; description: string; at: string; doc: ContentDoc };

/** Symulator SEO i treści (paczka „content”): obszar roboczy ucznia w zadaniu, z wersjami i oceną ostatniego oddania. */
export const contentWorkspaces = pgTable(
  "content_workspaces",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").notNull(),
    draft: jsonb("draft").$type<ContentDoc>().notNull(),
    // Optymistyczna blokada autozapisu, jak w auto_workspaces.
    revision: integer("revision").notNull().default(0),
    // Oddane wersje pracy (ostatnia = oceniona), najwyżej 10 ostatnich.
    versions: jsonb("versions").$type<ContentVersion[]>().notNull().default(sql`'[]'::jsonb`),
    publishes: integer("publishes").notNull().default(0),
    grade: jsonb("grade").$type<Grade>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("content_workspaces_player_scenario_idx").on(t.playerId, t.scenarioId), index("content_workspaces_session_idx").on(t.sessionId)],
);

/** Zadania SEO i treści w sesji (presety z lib/content/registry.ts). */
export const contentSessionConfig = pgTable("content_session_config", {
  sessionId: integer("session_id")
    .primaryKey()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  scenarios: text("scenarios").array().notNull().default(sql`'{}'::text[]`),
  rev: integer("rev").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Bajty obrazka w bazie (bytea). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

/** Pliki wgrane przez studentów w symulatorze SEO i treści (zadanie z Pomelli): zmniejszone obrazki JPEG/PNG/WebP. */
export const contentFiles = pgTable(
  "content_files",
  {
    id: text("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id")
      .notNull()
      .references(() => gamePlayers.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").notNull(),
    name: text("name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    data: bytea("data").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("content_files_player_scenario_idx").on(t.playerId, t.scenarioId), index("content_files_session_idx").on(t.sessionId)],
);

/**
 * Testy z pytaniami otwartymi (panel → Testy, publiczny link /t/<share_id>). Pytania z kluczem w JSON-ie (lib/tests/model.ts):
 * prowadzący zmienia klucz w dowolnej chwili, a ocena liczy się przy odczycie.
 */
export const tests = pgTable(
  "tests",
  {
    id: serial("id").primaryKey(),
    ownerId: ownerId(),
    title: text("title").notNull(),
    intro: text("intro").notNull().default(""),
    shareId: text("share_id").notNull(),
    universityCode: text("university_code").notNull().default("wsb"),
    isOpen: boolean("is_open").notNull().default(true),
    showHints: boolean("show_hints").notNull().default(true),
    showResults: boolean("show_results").notNull().default(false),
    questions: jsonb("questions").$type<TestQuestion[]>().notNull().default(sql`'[]'::jsonb`),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("tests_share_id_idx").on(t.shareId), index("tests_owner_idx").on(t.ownerId)],
);

/** Odpowiedzi do testu: imię wpisane przez osobę (bez konta), odpowiedzi i ręczne oceny prowadzącego. */
export const testSubmissions = pgTable(
  "test_submissions",
  {
    id: serial("id").primaryKey(),
    testId: integer("test_id")
      .notNull()
      .references(() => tests.id, { onDelete: "cascade" }),
    /** Losowy identyfikator do podglądu własnego wyniku (zapisany w przeglądarce piszącego). */
    token: text("token").notNull(),
    name: text("name").notNull(),
    answers: jsonb("answers").$type<TestAnswers>().notNull(),
    overrides: jsonb("overrides").$type<TestOverrides>().notNull().default(sql`'{}'::jsonb`),
    /** Pytania, przy których otwarto podpowiedź. */
    hintsUsed: text("hints_used").array().notNull().default(sql`'{}'::text[]`),
    /** Imię i teksty usunięte po pół roku (lib/retention.ts). */
    anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("test_submissions_token_idx").on(t.token), index("test_submissions_test_idx").on(t.testId)],
);
