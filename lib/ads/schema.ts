/** Walidacja kształtu szkicu kampanii na granicy HTTP (autozapis, publikacja, decyzje). Limity chronią bazę. */
import { z } from "zod";
import type { Campaign, Decision } from "./model";

const id = z.string().min(1).max(40);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const text = (max: number) => z.string().max(max);
const budget = z.object({ kind: z.enum(["daily", "lifetime"]), amount: z.number().min(0).max(1_000_000) }).nullable();
const aspect = z.enum(["1:1", "4:5", "9:16", "1.91:1", "16:9"]);

const media = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("library"), id }),
  z.object({
    kind: z.literal("upload"),
    id,
    aspect,
    thumb: z.string().max(120_000).regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/),
    name: text(120),
    declared: z.object({ style: z.enum(["product", "ugc", "lifestyle", "text", "spot", "beforeAfter"]), video: z.boolean(), hook: z.boolean() }),
  }),
]);

const ad = z.object({
  id,
  name: text(200),
  on: z.boolean(),
  identity: text(100),
  format: z.enum(["single", "carousel", "video"]),
  media: z.array(media).max(10),
  primaryText: text(2500),
  headline: text(255),
  description: text(255),
  cta: text(40),
  url: text(500),
  urlParams: text(500),
  spark: z.boolean().optional(),
});

const adSet = z.object({
  id,
  name: text(200),
  on: z.boolean(),
  conversionLocation: text(40),
  performanceGoal: text(40),
  pixel: z.boolean(),
  event: text(40),
  budget,
  bidAmount: z.number().min(0).max(100_000).nullable(),
  start: date,
  end: date.nullable(),
  audience: z.object({
    advantagePlus: z.boolean(),
    locations: z.array(z.object({ id: text(20), radiusKm: z.number().min(1).max(80).optional() })).max(25),
    ageMin: z.number().int().min(13).max(65),
    ageMax: z.number().int().min(13).max(65),
    gender: z.enum(["all", "male", "female"]),
    interests: z.array(text(40)).max(30),
  }),
  placements: z.object({ advantage: z.boolean(), selected: z.array(text(40)).max(30) }),
  ads: z.array(ad).max(10),
  devices: z.enum(["all", "android", "ios"]).optional(),
  dayparting: z.array(z.number().int().min(0).max(167)).max(168).nullable().optional(),
});

export const campaignSchema: z.ZodType<Campaign> = z.object({
  id,
  name: text(200),
  on: z.boolean(),
  objective: text(40).nullable(),
  specialCategories: z.array(text(40)).max(4),
  campaignBudget: z.boolean(),
  budget,
  bidStrategy: text(40),
  adSets: z.array(adSet).max(10),
});

export const decisionSchema: z.ZodType<Decision> = z.discriminatedUnion("kind", [
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("toggle"), target: id, on: z.boolean() }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("budget"), target: id, amount: z.number().min(0).max(100_000) }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("swap"), target: id, mediaId: id }),
]);
