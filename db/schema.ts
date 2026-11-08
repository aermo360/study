import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Wszystkie znaczniki czasu w UTC (timestamptz). Konwersja na Europe/Warsaw tylko w UI. */
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const universities = pgTable("universities", {
  code: text("code").primaryKey(), // wsb | dsw | pwr, zgodne z lib/universities.ts
  name: text("name").notNull(),
});

/** Historia stawek: obowiązuje najnowsza z valid_from <= data zajęć. Kwoty w groszach. */
export const rates = pgTable(
  "rates",
  {
    id: serial("id").primaryKey(),
    universityCode: text("university_code")
      .notNull()
      .references(() => universities.code),
    rateGrosze: integer("rate_grosze").notNull(),
    validFrom: date("valid_from", { mode: "string" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("rates_university_valid_from_idx").on(t.universityCode, t.validFrom),
    check("rates_positive", sql`${t.rateGrosze} > 0`),
  ],
);

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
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
    // Która gra (paczka treści): html = „Bitwa o <body>”, seo = „Bitwa o TOP 1”.
    game: text("game").notNull().default("html"),
    chatEnabled: boolean("chat_enabled").notNull().default(true),
    groupId: integer("group_id").references(() => groups.id),
    status: gameStatus("status").notNull().default("lobby"),
    durationMin: integer("duration_min").notNull().default(90),
    maxTeamSize: integer("max_team_size").notNull().default(4),
    cardsEnabled: boolean("cards_enabled").notNull().default(true),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    // Pauza: ile sekund zostało w chwili zatrzymania (endsAt jest wtedy nieaktualne).
    pausedRemainingS: integer("paused_remaining_s"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("game_sessions_code_idx").on(t.code),
    check("game_sessions_duration", sql`${t.durationMin} BETWEEN 5 AND 240`),
    check("game_sessions_team_size", sql`${t.maxTeamSize} BETWEEN 1 AND 12`),
    check("game_sessions_game", sql`${t.game} IN ('html', 'seo')`),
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
  (t) => [index("game_events_session_idx").on(t.sessionId, t.id)],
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
  (t) => [index("game_messages_session_idx").on(t.sessionId, t.id), check("game_messages_len", sql`char_length(${t.text}) BETWEEN 1 AND 400`)],
);
