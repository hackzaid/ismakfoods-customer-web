import { HomeView } from "@/components/home";
import { LaunchLogo } from "@/components/launch-logo";
import { getConfig, getServerMenu } from "@/lib/api";

export default async function HomePage() {
  const config = await getConfig().catch(() => null);
  const branchId = config?.branches[0]?.id ?? null;
  const menu = config ? await getServerMenu(config, branchId).catch(() => ({ categories: [], products: [] })) : { categories: [], products: [] };
  return (
    <>
      <LaunchLogo />
      <HomeView initial={{ branchId, ...menu }} />
    </>
  );
}
