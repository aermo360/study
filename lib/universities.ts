export const UNIVERSITY_CODES = ["wsb", "dsw", "pwr", "uo"] as const;
export type UniversityCode = (typeof UNIVERSITY_CODES)[number];

export const UNIVERSITIES: Record<UniversityCode, { name: string; short: string }> = {
  wsb: { name: "Uniwersytet WSB Merito", short: "WSB" },
  dsw: { name: "Dolnośląska Szkoła Wyższa", short: "DSW" },
  pwr: { name: "Politechnika Wrocławska", short: "PWr" },
  uo: { name: "Uniwersytet Opolski", short: "UO" },
};

export function isUniversityCode(value: unknown): value is UniversityCode {
  return typeof value === "string" && (UNIVERSITY_CODES as readonly string[]).includes(value);
}

export function nextUniversity(code: UniversityCode): UniversityCode {
  const i = UNIVERSITY_CODES.indexOf(code);
  return UNIVERSITY_CODES[(i + 1) % UNIVERSITY_CODES.length];
}
