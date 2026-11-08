"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { sendMessage } from "@/app/gra/actions";
import type { ChatMessage } from "@/lib/game/data";
import { useT } from "./lang-context";

type Channel = "team" | "all";

/**
 * Czat gry: zakładki „Drużyna” i „Wszyscy”. Tekst jest wyświetlany zwyczajnie (bez formatowania),
 * przekleństwa są już zamienione na serwerze, a pod taką wiadomością pojawia się dymek z kebabem.
 * Na telefonie czat otwiera się z przycisku 💬 z licznikiem nieprzeczytanych.
 */
export function Chat({
  code,
  me,
  messages,
  enabled,
  muted,
  onSent,
  onToast,
}: {
  code: string;
  me: number;
  messages: ChatMessage[];
  enabled: boolean;
  muted: boolean;
  onSent: () => void;
  onToast: (text: string) => void;
}) {
  const t = useT();
  const [channel, setChannel] = useState<Channel>("team");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<Record<Channel, number>>({ team: 0, all: 0 });
  const [busy, start] = useTransition();
  const list = useRef<HTMLOListElement>(null);
  const shown = messages.filter((m) => m.channel === channel);
  const last = (c: Channel) => messages.filter((m) => m.channel === c).at(-1)?.id ?? 0;
  const unread = (c: Channel) => messages.filter((m) => m.channel === c && m.id > seen[c] && m.playerId !== me).length;

  // Ostatnia wiadomość widocznej zakładki jest przeczytana; lista przewija się na dół.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSeen((s) => (s[channel] === last(channel) ? s : { ...s, [channel]: last(channel) }));
      list.current?.scrollTo({ top: list.current.scrollHeight });
    }, 0);
    return () => clearTimeout(timer);
  });

  if (!enabled && !messages.length) return null;
  const total = unread("team") + unread("all");

  const send = () =>
    start(async () => {
      const r = await sendMessage(code, channel, text);
      if (!r.ok) return onToast(r.error);
      setText("");
      if (r.censored) onToast(t("🥙 Kodziulo zjadł brzydkie słowo. Smacznego."));
      onSent();
    });

  return (
    <>
      <button type="button" className="gra-chat-fab" onClick={() => setOpen(true)} aria-label={t("Czat, nieprzeczytane: {n}", { n: total })}>
        💬{total > 0 && <span className="gra-chat-fab__n">{total}</span>}
      </button>
      <section className={`gra-chat ${open ? "is-open" : ""}`} aria-label={t("Czat")}>
        <div className="gra-chat__tabs" role="tablist">
          {(["team", "all"] as Channel[]).map((c) => (
            <button key={c} type="button" role="tab" aria-selected={channel === c} className={`gra-chat__tab ${channel === c ? "is-on" : ""}`} onClick={() => setChannel(c)}>
              {c === "team" ? t("🛡️ Drużyna") : t("🌍 Wszyscy")}
              {channel !== c && unread(c) > 0 && <span className="gra-chat__badge">{unread(c)}</span>}
            </button>
          ))}
          <button type="button" className="gra-chat__close" onClick={() => setOpen(false)} aria-label={t("Zamknij czat")}>
            ✕
          </button>
        </div>
        <ol className="gra-chat__list" ref={list}>
          {shown.length === 0 && <li className="gra-muted gra-small">{channel === "team" ? t("Cisza w drużynie. Napiszcie, kto bierze bossa.") : t("Nikt jeszcze nie rzucił wyzwania. Odważysz się?")}</li>}
          {shown.map((m) => (
            <li key={m.id} className={m.playerId === me ? "is-me" : ""}>
              <span className="gra-chat__who">
                {m.emoji} {m.nickname}
                {channel === "all" && <span className="gra-muted"> · {m.teamEmoji}</span>}
              </span>
              <span className="gra-chat__text">{m.text}</span>
              {m.censored && <span className="gra-chat__censored">{t("🥙 Kodziulo zjadł brzydkie słowo")}</span>}
            </li>
          ))}
        </ol>
        {enabled && !muted ? (
          <form
            className="gra-chat__form"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) send();
            }}
          >
            <input className="gra-input gra-chat__input" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder={channel === "team" ? t("Do drużyny…") : t("Do wszystkich…")} aria-label={t("Wiadomość")} />
            <button type="submit" className="gra-btn gra-btn--primary gra-btn--sm" disabled={busy || !text.trim()}>
              {t("Wyślij")}
            </button>
          </form>
        ) : (
          <p className="gra-small gra-muted">{muted ? t("Masz wyciszony czat. 🤐") : t("Prowadzący wyłączył czat. 🤐")}</p>
        )}
      </section>
    </>
  );
}
