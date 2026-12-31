import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInView } from "@/components/auth";
import { PageLoader } from "@/components/logo-loader";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SignInView />
    </Suspense>
  );
}
