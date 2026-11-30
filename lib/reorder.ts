"use client";

import { fetchReorder, type AppConfig } from "./api";
import { pluralize } from "./format";
import { actions } from "./store";

export type ReorderResult = { added: number; skipped: number; message: string };

/**
 * Puts an earlier order's dishes back in the cart at today's prices. Dishes that are gone, sold out, or were
 * ordered with options (which need choosing again) are skipped and counted, never silently dropped.
 */
export async function reorderIntoCart(token: string, orderId: number, config: AppConfig, branchId?: number | null): Promise<ReorderResult> {
  const { lines, products } = await fetchReorder(token, orderId, config, branchId);
  let added = 0, skipped = 0;
  for (const line of lines) {
    const product = products.find((entry) => entry.id === line.productId);
    const needsChoices = product?.variations.some((group) => group.required || group.min > 0);
    if (!product || !product.available || line.hadOptions || needsChoices) {
      skipped += 1;
      continue;
    }
    actions.addLine(product, {}, line.quantity, { silent: true });
    added += 1;
  }
  const message = added
    ? `${pluralize(added, "dish", "dishes")} added to your cart${skipped ? `; ${skipped} need${skipped === 1 ? "s" : ""} choosing again from the menu` : ""}.`
    : "None of these dishes can be added right now. They may be sold out, or need their options chosen again.";
  actions.showToast(message);
  return { added, skipped, message };
}
