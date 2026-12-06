"use client";

import { useEffect, useState } from "react";
import type { ArtSpec, CreativeIcon, LibraryCreative } from "@/lib/ads/creatives/library";
import type { Aspect, MediaRef } from "@/lib/ads/model";
import { creativeOf } from "@/lib/ads/creatives/library";

/**
 * Kreacje biblioteki rysowane w SVG (bez zdjęć z sieci i bez emoji, które na Windowsie wyglądają inaczej).
 * Film to storyboard z 3 kadrów przełączanych co 1,6 s, gdy `play`.
 */

const SIZE: Record<Aspect, [number, number]> = { "1:1": [100, 100], "4:5": [100, 125], "9:16": [100, 178], "1.91:1": [191, 100], "16:9": [178, 100] };

export function aspectBox(a: Aspect): [number, number] {
  return SIZE[a];
}

function Icon({ name, x, y, s, color, accent }: { name: CreativeIcon; x: number; y: number; s: number; color: string; accent: string }) {
  const k = s / 40;
  const t = `translate(${x - s / 2} ${y - s / 2}) scale(${k})`;
  const stroke = { fill: "none", stroke: color, strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "bike":
      return (
        <g transform={t}>
          <circle cx="9" cy="27" r="7.5" {...stroke} />
          <circle cx="31" cy="27" r="7.5" {...stroke} />
          <path d="M9 27 L16 15 L27 15 L31 27 M16 15 L21 27 L27 15 M14 11 h5 M27 15 l-2 -5 h4" {...stroke} />
          <circle cx="21" cy="27" r="1.8" fill={accent} />
        </g>
      );
    case "wrench":
      return (
        <g transform={t}>
          <path d="M28 6 a8 8 0 0 0 -9 11 L7 29 a3 3 0 0 0 4 4 L23 21 a8 8 0 0 0 11 -9 l-5 5 -5 -1 -1 -5 z" {...stroke} />
          <circle cx="9" cy="31" r="1.5" fill={accent} />
        </g>
      );
    case "cup":
      return (
        <g transform={t}>
          <path d="M7 15 h22 v9 a10 10 0 0 1 -10 10 h-2 a10 10 0 0 1 -10 -10 z M29 18 h3 a4 4 0 0 1 0 8 h-3" {...stroke} />
          <path d="M14 5 q3 3 0 6 M20 4 q3 3 0 6" {...stroke} stroke={accent} />
        </g>
      );
    case "croissant":
      return (
        <g transform={t}>
          <path d="M5 26 Q20 4 35 26 Q28 22 24 24 Q20 16 16 24 Q12 22 5 26 z" {...stroke} />
          <path d="M16 24 L18 18 M24 24 L22 18" {...stroke} stroke={accent} />
        </g>
      );
    case "bouquet":
      return (
        <g transform={t}>
          <circle cx="14" cy="11" r="5" fill={accent} />
          <circle cx="25" cy="10" r="5" fill={accent} opacity="0.8" />
          <circle cx="20" cy="17" r="5" fill={accent} opacity="0.9" />
          <path d="M12 21 L20 37 L28 21 M20 22 v10 M16 18 l4 8 M24 18 l-4 8" {...stroke} />
        </g>
      );
    case "gift":
      return (
        <g transform={t}>
          <rect x="7" y="15" width="26" height="20" rx="2" {...stroke} />
          <path d="M5 11 h30 v4 h-30 z M20 11 v24" {...stroke} />
          <path d="M20 11 q-8 -8 -10 -2 q0 3 10 2 q8 -8 10 -2 q0 3 -10 2" {...stroke} stroke={accent} />
        </g>
      );
    case "tag":
      return (
        <g transform={t}>
          <path d="M6 20 L20 6 h14 v14 L20 34 z" {...stroke} />
          <circle cx="28" cy="12" r="2.5" fill={accent} />
          <path d="M15 24 l10 -10" {...stroke} stroke={accent} />
        </g>
      );
    case "snow":
      return (
        <g transform={t}>
          <path d="M20 4 v32 M6 12 l28 16 M6 28 l28 -16" {...stroke} />
        </g>
      );
    case "tree":
      return (
        <g transform={t}>
          <path d="M20 4 L8 22 h8 L6 32 h28 L24 22 h8 z M20 32 v6" {...stroke} />
        </g>
      );
    case "phone":
      return (
        <g transform={t}>
          <rect x="11" y="4" width="18" height="32" rx="3" {...stroke} />
          <circle cx="20" cy="31" r="1.5" fill={accent} />
        </g>
      );
    case "person":
      return (
        <g transform={t}>
          <circle cx="20" cy="11" r="6" {...stroke} />
          <path d="M8 36 q12 -20 24 0" {...stroke} />
        </g>
      );
    case "box":
      return (
        <g transform={t}>
          <path d="M6 13 L20 6 L34 13 V29 L20 36 L6 29 z M6 13 L20 20 L34 13 M20 20 V36" {...stroke} />
        </g>
      );
    case "shoe":
      return (
        <g transform={t}>
          <path d="M4 28 V20 q4 -1 7 -6 l4 1 q2 5 9 7 l10 2 q4 1 4 5 V30 H4 z M4 30 h34" {...stroke} />
          <path d="M14 18 l3 -1 M16 21 l3 -1" {...stroke} />
          <rect x="4" y="30" width="34" height="3" rx="1.5" fill={accent} />
        </g>
      );
    case "paw":
      return (
        <g transform={t}>
          <path d="M20 21 c-6 0 -11 6 -11 11 c0 3 3 4 6 3 c2 -1 3 -1 5 -1 s3 0 5 1 c3 1 6 0 6 -3 c0 -5 -5 -11 -11 -11 z" {...stroke} />
          <circle cx="9" cy="17" r="3.5" fill={accent} />
          <circle cx="15.5" cy="9.5" r="3.5" fill={accent} />
          <circle cx="24.5" cy="9.5" r="3.5" fill={accent} />
          <circle cx="31" cy="17" r="3.5" fill={accent} />
        </g>
      );
    case "candle":
      return (
        <g transform={t}>
          <path d="M11 17 h18 v17 a2 2 0 0 1 -2 2 h-14 a2 2 0 0 1 -2 -2 z M11 24 h18 M20 17 v-4" {...stroke} />
          <path d="M20 3 q5 5 0 9 q-5 -4 0 -9 z" fill={accent} />
        </g>
      );
    case "lock":
      return (
        <g transform={t}>
          <rect x="8" y="18" width="24" height="18" rx="3" {...stroke} />
          <path d="M13 18 v-5 a7 7 0 0 1 14 0 v5" {...stroke} />
          <circle cx="20" cy="25" r="2.5" fill={accent} />
          <path d="M20 27 v4" {...stroke} stroke={accent} />
        </g>
      );
    case "sock":
      return (
        <g transform={t}>
          <path d="M14 4 h12 v18 l6 6 a5 5 0 0 1 -7 7 l-11 -11 z" {...stroke} />
          <path d="M14 10 h12 M14 15 h12" {...stroke} stroke={accent} />
        </g>
      );
    case "truck":
      return (
        <g transform={t}>
          <path d="M3 10 h22 v17 h-22 z M25 15 h7 l5 6 v6 h-12" {...stroke} />
          <circle cx="11" cy="30" r="3.5" fill={accent} />
          <circle cx="30" cy="30" r="3.5" fill={accent} />
        </g>
      );
    case "keyboard":
      return (
        <g transform={t}>
          <rect x="3" y="11" width="34" height="19" rx="3" {...stroke} />
          <path d="M8 17 h2 M13 17 h2 M18 17 h2 M23 17 h2 M28 17 h3 M8 21.5 h2 M13 21.5 h2 M23 21.5 h2 M28 21.5 h3 M12 26 h16" {...stroke} />
          <rect x="17" y="19.5" width="4" height="4" rx="1" fill={accent} />
        </g>
      );
    case "dice":
      return (
        <g transform={t}>
          <path d="M20 3 L35 11.5 L35 28.5 L20 37 L5 28.5 L5 11.5 Z" {...stroke} />
          <path d="M20 11 L29 26 L11 26 Z M20 3 L20 11 M35 11.5 L29 26 M5 11.5 L11 26 M20 37 L29 26 M20 37 L11 26" {...stroke} />
          <circle cx="20" cy="20.5" r="2.6" fill={accent} />
        </g>
      );
    case "spool":
      return (
        <g transform={t}>
          <circle cx="18" cy="20" r="14" {...stroke} />
          <circle cx="18" cy="20" r="9" {...stroke} stroke={accent} />
          <circle cx="18" cy="20" r="3.5" fill={accent} />
          <path d="M27 27 Q33 31 37 36" {...stroke} stroke={accent} />
        </g>
      );
    case "chart":
      return (
        <g transform={t}>
          <rect x="3" y="5" width="34" height="28" rx="3" {...stroke} />
          <path d="M9 27 V20 M16 27 V15 M23 27 V18 M30 27 V11" {...stroke} />
          <path d="M8 13 L16 9 L23 12 L31 6" {...stroke} stroke={accent} />
          <circle cx="31" cy="6" r="2.2" fill={accent} />
        </g>
      );
    case "doc":
      return (
        <g transform={t}>
          <path d="M9 3 H25 L33 11 V37 H9 Z M25 3 V11 H33" {...stroke} />
          <path d="M14 18 H28 M14 23 H28 M14 28 H22" {...stroke} />
          <rect x="13" y="8" width="8" height="5" rx="1" fill={accent} />
        </g>
      );
    case "handshake":
      return (
        <g transform={t}>
          <path d="M3 15 L10 12 L18 16 L24 12 L37 15 M10 12 L6 24 M37 15 L33 26" {...stroke} />
          <path d="M12 22 L17 27 M16 20 L21 25 M20 18 L25 23 M6 24 L14 31 Q16 32.5 18 31 L33 26" {...stroke} />
          <circle cx="24" cy="12" r="2" fill={accent} />
        </g>
      );
  }
}

function wrap(text: string, perLine: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > perLine && line) {
      lines.push(line);
      line = w;
    } else line = `${line} ${w}`.trim();
  }
  if (line) lines.push(line);
  return lines;
}

function Scene({ art, w, h, id }: { art: ArtSpec; w: number; h: number; id: string }) {
  const [bg, fg, accent] = art.palette;
  const cx = w / 2;
  const cy = h / 2;
  const m = Math.min(w, h);
  switch (art.scene) {
    case "product":
      return (
        <>
          <rect width={w} height={h} fill={bg} />
          <ellipse cx={cx} cy={cy + m * 0.3} rx={m * 0.32} ry={m * 0.05} fill={fg} opacity="0.08" />
          <Icon name={art.icon} x={cx} y={cy} s={m * 0.6} color={fg} accent={accent} />
          {art.overlay && (
            <g>
              <rect x={6} y={6} rx={4} width={Math.min(w - 12, art.overlay.length * 4.2 + 10)} height={14} fill={accent} />
              <text x={11} y={16} fontSize="8" fontWeight="700" fill="#fff">
                {art.overlay}
              </text>
            </g>
          )}
        </>
      );
    case "ugc":
      return (
        <>
          <defs>
            <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor={accent} stopOpacity="0.55" />
              <stop offset="1" stopColor={bg} />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#${id}-g)`} />
          <g transform={`rotate(-8 ${cx} ${cy})`}>
            <Icon name={art.icon} x={cx} y={cy - m * 0.05} s={m * 0.62} color={fg} accent={accent} />
          </g>
          <circle cx={10} cy={10} r={4} fill={fg} opacity="0.85" />
          <rect x={17} y={8} width={26} height={4} rx={2} fill={fg} opacity="0.7" />
          {art.caption &&
            wrap(art.caption, Math.floor(w / 5.2)).map((line, i, all) => (
              <text key={i} x={cx} y={h - 10 - (all.length - 1 - i) * 9} fontSize="7.5" fontWeight="700" textAnchor="middle" fill="#fff" stroke="#000" strokeWidth="2" paintOrder="stroke">
                {line}
              </text>
            ))}
        </>
      );
    case "lifestyle":
      return (
        <>
          <defs>
            <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={fg} />
              <stop offset="1" stopColor={accent} stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#${id}-s)`} />
          <circle cx={w * 0.75} cy={h * 0.35} r={m * 0.12} fill="#fff7d6" opacity="0.9" />
          <path d={`M0 ${h * 0.7} Q ${w * 0.25} ${h * 0.5} ${w * 0.5} ${h * 0.68} T ${w} ${h * 0.6} V ${h} H 0 z`} fill={bg} />
          <path d={`M0 ${h * 0.85} Q ${w * 0.4} ${h * 0.7} ${w} ${h * 0.82} V ${h} H 0 z`} fill={bg} opacity="0.85" />
          <Icon name={art.icon} x={w * 0.3} y={h * 0.62} s={m * 0.3} color="#10221a" accent={accent} />
        </>
      );
    case "text": {
      const lines = wrap(art.overlay ?? "", Math.max(8, Math.floor(w / 9)));
      const size = Math.min(14, (h * 0.6) / Math.max(lines.length, 1) / 1.2);
      return (
        <>
          <rect width={w} height={h} fill={bg} />
          {lines.map((line, i) => (
            <text key={i} x={cx} y={cy - ((lines.length - 1) * size * 1.2) / 2 + i * size * 1.2} fontSize={size} fontWeight="900" textAnchor="middle" fill={fg}>
              {line}
            </text>
          ))}
          <Icon name={art.icon} x={w - 14} y={h - 14} s={16} color={accent} accent={fg} />
        </>
      );
    }
    case "spot":
      return (
        <>
          <rect width={w} height={h} fill={bg} />
          <Icon name={art.icon} x={cx} y={cy - m * 0.04} s={m * 0.55} color={fg} accent={accent} />
          {art.overlay && (
            <text x={cx} y={h - 12} fontSize="8" letterSpacing="1.5" textAnchor="middle" fill={fg}>
              {art.overlay.toUpperCase()}
            </text>
          )}
        </>
      );
    case "grid": {
      const icons: CreativeIcon[] = ["bike", "person", "snow", "wrench"];
      const prices = ["1 899 zł", "149 zł", "59 zł", "49 zł"];
      return (
        <>
          <rect width={w} height={h} fill={bg} />
          {icons.map((ic, i) => {
            const x = (i % 2) * (w / 2);
            const y = Math.floor(i / 2) * (h / 2);
            return (
              <g key={ic}>
                <rect x={x + 3} y={y + 3} width={w / 2 - 6} height={h / 2 - 6} rx={4} fill="#fff" />
                <Icon name={ic} x={x + w / 4} y={y + h / 4 - 4} s={m * 0.22} color={fg} accent={accent} />
                <text x={x + w / 4} y={y + h / 2 - 9} fontSize="6.5" fontWeight="700" textAnchor="middle" fill={accent}>
                  {prices[i]}
                </text>
              </g>
            );
          })}
        </>
      );
    }
  }
}

export function CreativeArt({ creative, play = false, className }: { creative: LibraryCreative; play?: boolean; className?: string }) {
  const [frame, setFrame] = useState(0);
  const frames = creative.frames ?? [creative.art];
  useEffect(() => {
    if (!play || frames.length < 2) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1600);
    return () => clearInterval(t);
  }, [play, frames.length]);
  const [w, h] = SIZE[creative.aspect];
  const art = play ? frames[frame % frames.length] : creative.art;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={creative.alt} preserveAspectRatio="xMidYMid slice">
      <Scene art={art} w={w} h={h} id={creative.id} />
      {creative.kind === "video" && !play && (
        <g>
          <circle cx={w / 2} cy={h / 2} r={11} fill="#000" opacity="0.45" />
          <path d={`M${w / 2 - 3.5} ${h / 2 - 6} l10 6 l-10 6 z`} fill="#fff" />
          <rect x={w - 24} y={h - 13} width={20} height={9} rx={2} fill="#000" opacity="0.6" />
          <text x={w - 14} y={h - 6.5} fontSize="6" textAnchor="middle" fill="#fff">
            0:{String(creative.seconds ?? 0).padStart(2, "0")}
          </text>
        </g>
      )}
    </svg>
  );
}

/** Kreacja z biblioteki albo miniatura własnego pliku. */
export function MediaThumb({ media, play, className }: { media: MediaRef; play?: boolean; className?: string }) {
  if (media.kind === "upload") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={media.thumb} alt={media.name} style={{ objectFit: "cover" }} />;
  }
  const c = creativeOf(media.id);
  if (!c) return <div className={className} />;
  return <CreativeArt creative={c} play={play} className={className} />;
}
