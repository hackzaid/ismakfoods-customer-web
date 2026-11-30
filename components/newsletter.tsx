"use client";

import { useState } from "react";
import { subscribeNewsletter } from "@/lib/api";

/** Footer opt-in. No pop-ups; one field, one button, a clear result. */
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ tone: "ok" | "error"; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState({ tone: "error", message: "Enter a valid email address." });
      return;
    }
    setBusy(true);
    setState(null);
    try {
      await subscribeNewsletter(email);
      setState({ tone: "ok", message: "You're subscribed. Look out for offers and new dishes." });
      setEmail("");
    } catch (err) {
      const message = err instanceof Error && /exist/i.test(err.message) ? "That email is already subscribed." : "We couldn't subscribe you just now. Please try again.";
      setState({ tone: "error", message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="newsletter" onSubmit={submit} noValidate>
      <label htmlFor="newsletter-email" className="newsletter__label">Offers and new dishes, by email</label>
      <div className="newsletter__row">
        <input id="newsletter-email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
        <button type="submit" className="btn btn--secondary" disabled={busy} aria-busy={busy || undefined}>Subscribe</button>
      </div>
      {state ? <p className={`newsletter__note newsletter__note--${state.tone}`} role="status">{state.message}</p> : null}
    </form>
  );
}
