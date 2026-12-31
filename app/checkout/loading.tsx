import { PageLoader } from "@/components/logo-loader";

/** These pages are not product grids, so they use the brand loader instead of the menu-shaped skeleton. */
export default function Loading() {
  return <PageLoader />;
}
