"use client";

import { ArrowLeft, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "@/lib/scroll-lock";
import { useMenu, type MenuData } from "./menu-data";
import { ProductDetail, ProductPhoto } from "./product";
import { ButtonLink, IconButton } from "./ui";

function useProduct(initial: MenuData, id: number) {
  const { products, loading } = useMenu(initial);
  return { product: products.find((entry) => entry.id === id) ?? null, loading };
}

function NotFound() {
  return (
    <div className="empty">
      <p className="t-heading-sm">This dish is not on the menu</p>
      <p className="c-secondary">It may have been removed or is not offered at this branch.</p>
      <ButtonLink href="/menu" variant="secondary">Back to the menu</ButtonLink>
    </div>
  );
}

export function ProductPageView({ initial, id }: { initial: MenuData; id: number }) {
  const router = useRouter();
  const { product, loading } = useProduct(initial, id);
  if (loading) return <div className="container"><div className="skeleton" style={{ height: 320, marginTop: 24 }} /></div>;
  if (!product) return <div className="container"><NotFound /></div>;
  return (
    <div className="product-page product-detail">
      <div className="product-page__media">
        <ProductPhoto product={product} />
        <IconButton icon={ArrowLeft} variant="secondary" label="Back to the menu" className="product-page__back" onClick={() => router.push("/menu")} />
      </div>
      <div className="stack">
        <ProductDetail product={product} onAdded={() => router.push("/menu")} />
      </div>
    </div>
  );
}

export function ProductDialog({ initial, id }: { initial: MenuData; id: number }) {
  const router = useRouter();
  const { product, loading } = useProduct(initial, id);
  const close = () => router.back();
  // On phones the whole dialog scrolls: once the photo has gone by, the close button sits in a solid bar with the dish name.
  const [pastPhoto, setPastPhoto] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Whatever opened the dialog gets keyboard focus back when it closes.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.back();
      if (event.key !== "Tab" || !dialogRef.current) return;
      // Tab goes round inside the dialog instead of wandering into the page behind it.
      const stops = dialogRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled)");
      const first = stops[0], last = stops[stops.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);
      if (event.shiftKey ? !inside || document.activeElement === first : !inside || document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const unlock = lockPageScroll();
    closeRef.current?.focus({ preventScroll: true });
    return () => { document.removeEventListener("keydown", onKey); unlock(); opener?.focus({ preventScroll: true }); };
  }, [router, opener]);

  return (
    <div className="scrim" onClick={(event) => event.target === event.currentTarget && close()}>
      <div
        ref={dialogRef} className="dialog dialog--product" role="dialog" aria-modal="true" aria-label={product?.name ?? "Dish"}
        onScroll={(event) => {
          const { scrollTop, clientWidth } = event.currentTarget;
          if (event.target === event.currentTarget) setPastPhoto(scrollTop > clientWidth * 0.75 - 56);
        }}
      >
        <div className="dialog__bar" data-solid={pastPhoto}>
          <IconButton icon={X} variant="secondary" label="Close" onClick={close} ref={closeRef} />
          <span className="dialog__bar-title t-heading-sm" aria-hidden>{product?.name}</span>
        </div>
        {loading ? <div className="skeleton" style={{ height: 320, margin: 24, flex: 1 }} /> : !product ? <NotFound /> : (
          <>
            <ProductPhoto product={product} />
            <div className="dialog__panel">
              <div className="dialog__scroll">
                <ProductDetail product={product} onAdded={close} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
