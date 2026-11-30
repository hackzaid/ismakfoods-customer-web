import type { Metadata } from "next";
import { ReceiptView } from "@/components/account";

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReceiptView orderId={Number(id)} />;
}