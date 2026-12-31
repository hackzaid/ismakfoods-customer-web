"use client";

import { ImagePlus, Loader2, SendHorizontal, X } from "lucide-react";
import { LogoLoader } from "./logo-loader";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/api";
import { useLoaderHold } from "@/lib/loader-hold";
import { usePolling } from "@/lib/polling";
import { clockTime } from "@/lib/eta";
import { Alert } from "./ui";

type Props = {
  load: () => Promise<ChatMessage[]>;
  send: (message: string, images: File[]) => Promise<void>;
  /** How often to check for replies while the conversation is on screen. */
  everyMs?: number;
  empty: string;
  placeholder?: string;
  label: string;
};

const MAX_IMAGES = 3;

function stamp(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date().toDateString() === date.toDateString();
  return today ? clockTime(date) : `${date.toLocaleDateString("en-UG", { day: "numeric", month: "short" })}, ${clockTime(date)}`;
}

/** A plain conversation: messages oldest first, a composer with optional photos. Checks for replies while visible. */
export function Chat({ load, send, everyMs = 8000, empty, placeholder = "Write a message", label }: Props) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const busy = useLoaderHold(messages === null && !error);
  const list = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const lastCount = useRef(0);

  const refresh = useCallback(async () => {
    try {
      setMessages(await load());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Messages could not be loaded.");
    }
  }, [load]);

  usePolling(refresh, everyMs);

  // Keep the newest message in view when one arrives.
  useEffect(() => {
    const count = busy ? 0 : messages?.length ?? 0;
    if (count !== lastCount.current && list.current) list.current.scrollTop = list.current.scrollHeight;
    lastCount.current = count;
  }, [messages, busy]);

  async function submit() {
    if ((!draft.trim() && !images.length) || sending) return;
    setSending(true);
    setError(null);
    try {
      await send(draft, images);
      setDraft("");
      setImages([]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your message could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat" aria-label={label}>
      <div className="chat__list" ref={list} role="log" aria-live="polite">
        {busy ? <div className="chat__loading"><LogoLoader label="Loading messages" size={64} showLabel /></div> : null}
        {!busy && messages && !messages.length ? <p className="chat__empty c-secondary">{empty}</p> : null}
        {busy ? null : messages?.map((message) => (
          <div key={message.id} className={`chat__bubble ${message.mine ? "chat__bubble--mine" : ""}`}>
            {!message.mine && message.sender ? <span className="chat__sender">{message.sender}</span> : null}
            {message.text ? <p>{message.text}</p> : null}
            {message.images.length ? (
              <div className="chat__images">
                {/* eslint-disable-next-line @next/next/no-img-element -- photos customers and riders send; arbitrary sizes from the API */}
                {message.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Photo in message" loading="lazy" /></a>)}
              </div>
            ) : null}
            {stamp(message.at) ? <time className="chat__time" dateTime={message.at ?? undefined}>{stamp(message.at)}</time> : null}
          </div>
        ))}
      </div>
      {error && !busy ? <Alert tone="danger" title={error} /> : null}
      {images.length ? (
        <div className="chat__attachments">
          {images.map((image, index) => (
            <span key={`${image.name}-${index}`} className="chat__attachment">
              {image.name}
              <button type="button" aria-label={`Remove ${image.name}`} onClick={() => setImages(images.filter((_, i) => i !== index))}><X aria-hidden /></button>
            </span>
          ))}
        </div>
      ) : null}
      <div className="chat__composer">
        <input
          ref={file}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            const picked = Array.from(event.target.files ?? []).filter((entry) => entry.type.startsWith("image/"));
            setImages([...images, ...picked].slice(0, MAX_IMAGES));
            event.target.value = "";
          }}
        />
        <button type="button" className="icon-btn" aria-label="Add a photo" disabled={images.length >= MAX_IMAGES} onClick={() => file.current?.click()}><ImagePlus aria-hidden /></button>
        <textarea
          className="chat__input"
          rows={1}
          value={draft}
          placeholder={placeholder}
          aria-label="Message"
          maxLength={1000}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit();
            }
          }}
        />
        <button type="button" className="icon-btn icon-btn--primary" aria-label="Send" disabled={sending || (!draft.trim() && !images.length)} onClick={() => void submit()}>
          {sending ? <Loader2 className="spin" aria-hidden /> : <SendHorizontal aria-hidden />}
        </button>
      </div>
    </div>
  );
}
