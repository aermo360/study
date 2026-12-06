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
  format: z.enum(["single", "carousel", "video", "text"]),
  media: z.array(media).max(10),
  primaryText: text(3000),
  headline: text(255),
  description: text(255),
  cta: text(40),
  url: text(500),
  urlParams: text(500),
  spark: z.boolean().optional(),
  rsa: z
    .object({
      headlines: z.array(z.object({ text: text(120), pin: z.number().int().min(1).max(3).nullable() })).max(15),
      descriptions: z.array(z.object({ text: text(300), pin: z.number().int().min(1).max(2).nullable() })).max(4),
      path1: text(60),
      path2: text(60),
    })
    .optional(),
  body: text(2500).optional(),
  allowComments: z.boolean().optional(),
  leadForm: z
    .object({
      name: text(200),
      headline: text(120),
      details: text(300),
      fields: z.array(text(40)).max(12),
      questions: z.array(text(150)).max(3),
      privacyUrl: text(500),
      thankYou: text(300),
      thankYouUrl: text(1000),
    })
    .optional(),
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
    languages: z.array(z.enum(["pl", "en", "uk", "de"])).max(4).optional(),
  }),
  placements: z.object({ advantage: z.boolean(), selected: z.array(text(40)).max(30) }),
  ads: z.array(ad).max(10),
  devices: z.enum(["all", "android", "ios"]).optional(),
  dayparting: z.array(z.number().int().min(0).max(167)).max(168).nullable().optional(),
  keywords: z.array(text(120)).max(200).optional(),
  communities: z.array(z.string().regex(/^r\/[A-Za-z0-9_]{2,21}$/)).max(50).optional(),
  linkedin: z
    .object({
      functions: z.array(text(40)).max(30),
      seniorities: z.array(text(40)).max(10),
      titles: z.array(text(40)).max(100),
      industries: z.array(text(40)).max(100),
      sizes: z.array(text(40)).max(9),
      locationType: z.enum(["recent_or_permanent", "permanent", "recent"]),
      language: z.enum(["pl", "en"]),
    })
    .optional(),
});

const google = z.object({
  focus: z.enum(["conversions", "conversion_value", "clicks", "impression_share"]),
  target: z.number().min(0).max(100_000).nullable(),
  maxCpc: z.number().min(0).max(10_000).nullable(),
  conversionGoals: z.array(text(40)).max(10),
  searchPartners: z.boolean(),
  display: z.boolean(),
  locations: z.array(z.object({ id: text(20), radiusKm: z.number().min(1).max(80).optional() })).max(25),
  locationMode: z.enum(["presence", "interest"]),
  languages: z.array(text(10)).max(20),
  audiences: z.array(text(40)).max(20),
  audienceMode: z.enum(["observation", "targeting"]),
  schedule: z.object({ days: z.array(z.number().int().min(0).max(6)).max(7), from: z.number().int().min(0).max(24), to: z.number().int().min(0).max(24) }).nullable(),
  start: date,
  end: date.nullable(),
  autoTagging: z.boolean(),
  trackingTemplate: text(500),
  urlSuffix: text(500),
  aiMax: z.boolean(),
  negatives: z.array(text(120)).max(300),
  sitelinks: z.array(z.object({ text: text(80), line1: text(100), line2: text(100), url: text(500) })).max(20),
  callouts: z.array(text(80)).max(20),
  snippet: z.object({ header: text(40), values: z.array(text(80)).max(10) }).nullable(),
  phone: text(30),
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
  google: google.optional(),
});

export const decisionSchema: z.ZodType<Decision> = z.discriminatedUnion("kind", [
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("toggle"), target: id, on: z.boolean() }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("budget"), target: id, amount: z.number().min(0).max(100_000) }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("swap"), target: id, mediaId: id }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("negative"), target: id, text: z.string().trim().min(1).max(120) }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("keyword"), target: id, text: z.string().trim().min(1).max(120) }),
  z.object({ day: z.number().int().min(1).max(30), kind: z.literal("bid"), target: id, amount: z.number().min(0).max(10_000) }),
]);
