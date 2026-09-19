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
