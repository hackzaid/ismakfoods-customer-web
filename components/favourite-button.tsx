"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import type { Product } from "@/lib/api";
import { toggleFavourite, useFavourites } from "@/lib/favourites";
import { useStore } from "@/lib/store";
import { useBranch, useConfig } from "./config-context";

/** Heart toggle. Signed-out customers are sent to sign in and brought back. */
export function FavouriteButton({ product, className }: { product: Product; className?: string }) {
  const config = useConfig();
  const branch = useBranch();
  const { token } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const { ids } = useFavourites(token, config, branch?.id);
  const saved = ids.has(product.id);
  return (
    <button
      type="button"
      className={["favourite", saved && "favourite--on", className].filter(Boolean).join(" ")}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!token) router.push(`/sign-in?next=${encodeURIComponent(pathname)}`);
        else void toggleFavourite(token, product);
      }}
    >
      <Heart aria-hidden />
    </button>
  );
}
