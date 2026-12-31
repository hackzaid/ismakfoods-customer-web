"use client";

import { Leaf, SearchX } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { pluralize } from "@/lib/format";
import { useBranch, useConfig } from "./config-context";
import { groupByCategory, useMenu, type MenuData } from "./menu-data";
import { ProductCard } from "./product";
import { Alert, ButtonLink } from "./ui";

function slug(id: number) {
  return `category-${id}`;
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!ids.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-160px 0px -60% 0px" }
    );
    ids.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active ?? ids[0] ?? null;
}

/** One underline that slides to the active tab, and keeps that tab scrolled into view on narrow screens. */
function useCategoryIndicator(active: string | null, ids: string[]) {
  const barRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bar = barRef.current, indicator = indicatorRef.current;
    const tab = bar?.querySelector<HTMLElement>(`[data-section="${active}"]`);
    if (!bar || !indicator || !tab) return;
    const place = () => {
      indicator.style.width = `${tab.offsetWidth}px`;
      indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
    };
    place();
    const target = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
    bar.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    // Tabs change width when the web font arrives and move when the window is resized.
    const observer = new ResizeObserver(place);
    observer.observe(bar);
    observer.observe(tab);
    return () => observer.disconnect();
  }, [active, ids]);
  return { barRef, indicatorRef };
}

export function MenuView({ initial }: { initial: MenuData }) {
  const branch = useBranch();
  const config = useConfig();
  const { categories, products, loading, error } = useMenu(initial);
  const [diet, setDiet] = useState<{ veg: boolean; halal: boolean }>({ veg: false, halal: false });
  // Only offer a filter when the business turned its labels on and at least one dish carries it.
  const offerVeg = Boolean(config?.vegLabels) && products.some((product) => product.veg);
  const offerHalal = Boolean(config?.halalLabels) && products.some((product) => product.halal);
  const shown = useMemo(
    () => products.filter((product) => (!diet.veg || product.veg) && (!diet.halal || product.halal)),
    [products, diet]
  );
  const groups = useMemo(() => groupByCategory(categories, shown), [categories, shown]);
  const ids = useMemo(() => groups.map((group) => slug(group.category.id)), [groups]);
  const active = useActiveSection(ids);
  const { barRef, indicatorRef } = useCategoryIndicator(active, ids);
  // While another branch's menu loads, keep the current one on screen, dimmed, instead of a blank skeleton.
  const showSkeleton = loading && !groups.length;

  function jump(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="page">
      <div className="container page-head">
        <h1 className="t-heading-xl">Menu</h1>
        {branch ? <p className="t-body-lg c-secondary">Ordering from {branch.name}{branch.address ? ` · ${branch.address}` : ""}</p> : null}
        {offerVeg || offerHalal ? (
          <div className="diet-filters" role="group" aria-label="Dietary filters">
            {offerVeg ? (
              <button type="button" className="chip" aria-pressed={diet.veg} onClick={() => setDiet((current) => ({ ...current, veg: !current.veg }))}>
                <Leaf aria-hidden />Vegetarian
              </button>
            ) : null}
            {offerHalal ? (
              <button type="button" className="chip" aria-pressed={diet.halal} onClick={() => setDiet((current) => ({ ...current, halal: !current.halal }))}>
                Halal
              </button>
            ) : null}
            {diet.veg || diet.halal ? <span className="t-body-sm c-tertiary" aria-live="polite">{pluralize(shown.length, "dish", "dishes")}</span> : null}
          </div>
        ) : null}
      </div>

      {groups.length ? (
        <nav className="category-bar" aria-label="Menu categories">
          <div className="container category-bar__scroll" ref={barRef}>
            {groups.map((group) => {
              const id = slug(group.category.id);
              return (
                <button key={id} type="button" data-section={id} className="category-tab" aria-current={active === id ? "true" : undefined} onClick={() => jump(id)}>
                  {group.category.name}
                </button>
              );
            })}
            <span className="category-indicator" ref={indicatorRef} aria-hidden />
          </div>
        </nav>
      ) : null}

      <div className="container menu-content" aria-busy={loading || undefined}>
        {error ? <div style={{ paddingTop: 24 }}><Alert tone="danger" title="Menu unavailable">{error}</Alert></div> : null}
        {showSkeleton ? (
          <div className="product-grid" style={{ paddingTop: 24 }}>
            {Array.from({ length: 8 }, (_, index) => <div key={index} className="skeleton" style={{ height: 128 }} />)}
          </div>
        ) : null}
        {!loading && !error && !groups.length ? (
          <div className="empty">
            <SearchX aria-hidden />
            <p className="t-heading-sm">No dishes available right now</p>
            <p className="c-secondary">{diet.veg || diet.halal ? "No dishes match these filters at this branch." : "This branch has not published its menu yet. Try another branch."}</p>
          </div>
        ) : null}
        {groups.map((group, groupIndex) => (
          <section key={group.category.id} id={slug(group.category.id)} className="menu-section" aria-labelledby={`${slug(group.category.id)}-title`}>
            <div className="menu-section__head">
              <h2 className="t-heading-lg" id={`${slug(group.category.id)}-title`}>{group.category.name}</h2>
              <span className="t-body-md c-tertiary">{pluralize(group.products.length, "item")}</span>
            </div>
            <div className="product-grid">
              {group.products.map((product, index) => <ProductCard key={product.id} product={product} priority={groupIndex === 0 && index < 4} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function SearchResults({ initial, query }: { initial: MenuData; query: string }) {
  const { products, loading } = useMenu(initial);
  const term = query.trim().toLowerCase();
  const results = term ? products.filter((product) => `${product.name} ${product.description}`.toLowerCase().includes(term)) : [];
  return (
    <div className="page">
      <div className="container page-head">
        <h1 className="t-heading-xl">{term ? `Results for “${query}”` : "Search the menu"}</h1>
        {term && !loading ? <p className="t-body-lg c-secondary">{pluralize(results.length, "dish", "dishes")} found</p> : null}
      </div>
      <div className="container">
        {results.length ? (
          <div className="product-grid">{results.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : !loading ? (
          <div className="empty">
            <SearchX aria-hidden />
            <p className="t-heading-sm">No dishes match your search</p>
            <p className="c-secondary">Check the spelling or browse the full menu.</p>
            <ButtonLink href="/menu" variant="secondary">Back to the menu</ButtonLink>
          </div>
        ) : null}
      </div>
    </div>
  );
}
