import type { Metadata } from "next";
import Link from "next/link";
import { ContactActions } from "@/components/join-page";
import { ProductCard } from "@/components/product";
import { StaticPage } from "@/components/static-page";
import { getConfig, getServerMenu } from "@/lib/api";

export const metadata: Metadata = {
  title: "Catering and events",
  description: "Platters and large orders from Ismak Foods for offices, parties and events in Kampala."
};

const ENQUIRY_TEMPLATE = `Hello Ismak Foods,

I would like to order food for an event.

Date and time:
Number of guests:
Delivery address, or pickup branch:
Dishes or platters we are interested in:
Dietary needs (vegetarian, halal, allergies):
Name and phone number:

Thank you.`;

export default async function CateringPage() {
  const config = await getConfig().catch(() => null);
  const branchId = config?.branches[0]?.id ?? null;
  const menu = config ? await getServerMenu(config, branchId).catch(() => null) : null;
  const platterCategory = menu?.categories.find((category) => /platter|combo/i.test(category.name)) ?? null;
  const platters = platterCategory && menu ? menu.products.filter((product) => product.categoryIds.includes(platterCategory.id) && product.available) : [];

  return (
    <StaticPage title="Catering and events" draft={false}>
      <p>
        Feeding a team lunch, a birthday, a meeting or a family gathering? We prepare sharing platters and larger orders from our
        menu, ready for delivery or for collection from a branch.
      </p>

      {platters.length ? (
        <>
          <h2>Sharing platters</h2>
          <p>These platters are on our menu every day. Order a few for small groups straight from the site, or ask us to scale them up.</p>
          <div className="product-grid">
            {platters.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
          {platterCategory ? <p><Link className="text-link" href={`/menu#category-${platterCategory.id}`}>See all platters on the menu</Link></p> : null}
        </>
      ) : null}

      <h2>Good for</h2>
      <ul className="prose-list">
        <li>Office lunches and meetings</li>
        <li>Birthdays, graduations and family gatherings</li>
        <li>Workshops, launches and community events</li>
      </ul>

      <h2>What to tell us</h2>
      <ul className="prose-list">
        <li>The date and time you need the food</li>
        <li>How many people you are feeding</li>
        <li>Where to deliver it, or which branch you will collect from</li>
        <li>The dishes or platters you would like, and any dietary needs</li>
      </ul>
      <p>We will confirm what we can prepare and the total price before you commit. For large orders, get in touch as early as you can so the kitchen can plan.</p>

      <h2>Get in touch</h2>
      <ContactActions config={config} subject="Catering enquiry" body={ENQUIRY_TEMPLATE} />
    </StaticPage>
  );
}
