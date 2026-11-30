"use client";

import { Clock, Search, TrendingUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { fetchPopularTags, fetchSearchSuggestions } from "@/lib/api";
import { useBranch } from "./config-context";

const RECENT_KEY = "ismakfoods.customer.recent-searches";

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((entry) => typeof entry === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(term: string) {
  const next = [term, ...readRecent().filter((entry) => entry.toLowerCase() !== term.toLowerCase())].slice(0, 5);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

/** Bold the part of a suggestion the customer has already typed. */
function Highlight({ text, term }: { text: string; term: string }) {
  const at = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<strong>{text.slice(at, at + term.length)}</strong>{text.slice(at + term.length)}</>;
}

type Item = { kind: "suggestion" | "recent" | "popular"; label: string };

/**
 * Menu search with suggestions after two letters, and recent searches plus popular tags when empty.
 * A combobox: arrow keys move through the list, Enter searches, Escape closes.
 */
export function SearchSuggest({ variant, initial = "", placeholder = "Search the menu", className }: {
  variant: "header" | "hero"; initial?: string; placeholder?: string; className?: string;
}) {
  const router = useRouter();
  const branch = useBranch();
  const listId = useId();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [suggestions, setSuggestions] = useState<{ term: string; items: string[] }>({ term: "", items: [] });
  const [popular, setPopular] = useState<string[] | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);
  const term = value.trim();

  // Suggestions for what has been typed, 200 ms after typing stops.
  useEffect(() => {
    if (term.length < 2) return;
    let alive = true;
    const timer = setTimeout(() => {
      fetchSearchSuggestions(term, branch?.id).then((items) => alive && setSuggestions({ term, items })).catch(() => undefined);
    }, 200);
    return () => { alive = false; clearTimeout(timer); };
  }, [term, branch?.id]);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!boxRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function onFocus() {
    setRecent(readRecent());
    setOpen(true);
    if (popular === null) fetchPopularTags().then(setPopular).catch(() => setPopular([]));
  }

  const items: Item[] = term.length >= 2
    ? (suggestions.term === term ? suggestions.items : []).map((label) => ({ kind: "suggestion" as const, label }))
    : [...recent.map((label) => ({ kind: "recent" as const, label })), ...(popular ?? []).filter((tag) => !recent.includes(tag)).map((label) => ({ kind: "popular" as const, label }))];

  function go(query: string) {
    const clean = query.trim();
    setOpen(false);
    if (!clean) {
      router.push("/menu");
      return;
    }
    saveRecent(clean);
    setValue(clean);
    router.push(`/search?q=${encodeURIComponent(clean)}`);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    go(active >= 0 && items[active] ? items[active].label : value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActive((index) => Math.min(items.length - 1, index + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(-1, index - 1)); }
    else if (event.key === "Escape") { setOpen(false); setActive(-1); }
  }

  const showList = open && items.length > 0;
  const fieldClass = variant === "hero" ? "hero-search__field" : "search";
  return (
    <div className={["search-suggest", `search-suggest--${variant}`, className].filter(Boolean).join(" ")} ref={boxRef}>
      <form role="search" className={variant === "hero" ? "hero-search" : undefined} onSubmit={submit}>
        <label className={fieldClass}>
          <Search aria-hidden />
          <span className="sr-only">Search the menu</span>
          <input
            type="search" value={value} placeholder={placeholder} enterKeyHint="search" autoComplete="off"
            role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            onChange={(event) => { setValue(event.target.value); setActive(-1); setOpen(true); }}
            onFocus={onFocus} onKeyDown={onKeyDown}
          />
          {value ? <button type="button" className="search-suggest__clear" aria-label="Clear search" onClick={() => { setValue(""); setActive(-1); }}><X aria-hidden /></button> : null}
        </label>
        {variant === "hero" ? <button type="submit" className="hero-search__button">Search</button> : null}
      </form>
      {showList ? (
        <ul className="search-suggest__list" id={listId} role="listbox" aria-label="Search suggestions">
          {items.map((item, index) => (
            <li
              key={`${item.kind}-${item.label}`} id={`${listId}-${index}`} role="option" aria-selected={index === active}
              className="search-suggest__item" onMouseDown={(event) => event.preventDefault()} onClick={() => go(item.label)} onMouseEnter={() => setActive(index)}
            >
              {item.kind === "recent" ? <Clock aria-hidden /> : item.kind === "popular" ? <TrendingUp aria-hidden /> : <Search aria-hidden />}
              <span><Highlight text={item.label} term={item.kind === "suggestion" ? term : ""} /></span>
              {item.kind !== "suggestion" ? <span className="search-suggest__tag">{item.kind === "recent" ? "Recent" : "Popular"}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
