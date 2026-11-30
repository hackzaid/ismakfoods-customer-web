"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchBanners, type Banner } from "@/lib/api";
import { useFavourites } from "@/lib/favourites";
import { useStore } from "@/lib/store";
import { useBranch, useConfig } from "./config-context";
import { ProductCard } from "./product";
import { SmoothImage } from "./smooth-image";
import { ButtonLink } from "./ui";

/** Offers set up in the backoffice. Nothing renders until there is at least one active banner. */
export function Promotions() {
  const config = useConfig();
  const branch = useBranch();
  const [banners, setBanners] = useState<Banner[]>([]);
  useEffect(() => {
    if (!config) return;
    let alive = true;
    fetchBanners(config, branch?.id).then((list) => alive && setBanners(list)).catch(() => undefined);
    return () => { alive = false; };
  }, [config, branch?.id]);
  if (!banners.length) return null;
  return (
    <section className="container home-section home-section--tight" aria-label="Offers">
      <div className="promos">
        {banners.map((banner) => {
          const image = <SmoothImage className="promo__image" src={banner.imageUrl} alt={banner.title || "Offer"} width={960} height={400} sizes="(max-width: 767px) 88vw, 600px" />;
          return banner.href
            ? <Link key={banner.id} href={banner.href} className="promo" scroll={banner.href.startsWith("/product/") ? false : undefined}>{image}</Link>
            : <div key={banner.id} className="promo">{image}</div>;
        })}
      </div>
    </section>
  );
}

/** The signed-in customer's saved dishes, available at the selected branch. */
export function FavouritesRow() {
  const config = useConfig();
  const branch = useBranch();
  const { token } = useStore();
  const { products } = useFavourites(token, config, branch?.id);
  const available = products.filter((product) => product.available).slice(0, 4);
  if (!available.length) return null;
  return (
    <section className="container home-section" aria-labelledby="favourites-title">
      <div className="home-section__head">
        <div className="stack gap-xs">
          <h2 id="favourites-title" className="t-heading-lg">Your favourites</h2>
          <p className="c-secondary">Dishes you saved</p>
        </div>
        {products.length > 4 ? <ButtonLink href="/account/favourites" variant="secondary">See all</ButtonLink> : null}
      </div>
      <div className="product-grid">
        {available.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}
