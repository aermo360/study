import { UNIVERSITIES, UNIVERSITY_CODES } from "@/lib/universities";

/**
 * All logos are rendered; CSS shows the one matching the active
 * [data-uni] so the skin can switch client-side without re-rendering.
 * PLACEHOLDER: text wordmarks until official logo files land in
 * public/logos/<code>.svg.
 */
export function UniLogo() {
  return (
    <div className="uni-logo" aria-hidden>
      {UNIVERSITY_CODES.map((code) => (
        <span key={code} data-for={code}>
          {UNIVERSITIES[code].short}
        </span>
      ))}
    </div>
  );
}
