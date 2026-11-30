import type { Metadata } from "next";
import { UpdatesView } from "@/components/account";

export const metadata: Metadata = { title: "Updates", robots: { index: false } };

export default function UpdatesPage() {
  return <UpdatesView />;
}