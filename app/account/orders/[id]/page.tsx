import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetailView } from "@/components/account";
import { PageLoader } from "@/components/logo-loader";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<PageLoader label="Loading your order" />}>
      <OrderDetailView orderId={Number(id)} />
    </Suspense>
  );
}
