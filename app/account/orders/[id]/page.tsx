import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading, OrderDetailView } from "@/components/account";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<AccountLoading />}>
      <OrderDetailView orderId={Number(id)} />
    </Suspense>
  );
}
