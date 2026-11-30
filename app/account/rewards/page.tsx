import type { Metadata } from "next";
import { RewardsView } from "@/components/account";

export const metadata: Metadata = { title: "Rewards", robots: { index: false } };

export default function RewardsPage() {
  return <RewardsView />;
}
