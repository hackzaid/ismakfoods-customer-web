import type { Metadata } from "next";
import { ContactActions } from "@/components/join-page";
import { StaticPage } from "@/components/static-page";
import { getConfig } from "@/lib/api";
import { formatTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Become a rider",
  description: "Deliver Ismak Foods orders across Kampala. See what you need and how to apply."
};

const APPLICATION_TEMPLATE = `Hello Ismak Foods,

I would like to apply as a delivery rider.

Full name:
Phone number:
Area I live in:
Do I have my own motorbike? (yes / no)
Riding permit number:
Branch closest to me:

Thank you.`;

export default async function RidersPage() {
  const config = await getConfig().catch(() => null);
  const branches = config?.branches ?? [];
  const open = formatTime(config?.openTime);
  const close = formatTime(config?.closeTime);
  return (
    <StaticPage title="Become a rider" draft={false}>
      <p>
        Riders are how our food reaches customers across Kampala. You collect orders from an Ismak Foods branch and deliver them
        while they are still hot. If you know the city well and take pride in getting things right, we would like to hear from you.
      </p>

      <h2>What you need</h2>
      <ul className="prose-list">
        <li>A valid riding permit</li>
        <li>A smartphone with data, to receive orders and navigate</li>
        <li>Good knowledge of Kampala&apos;s roads and neighbourhoods</li>
        <li>A friendly, reliable attitude with customers</li>
      </ul>

      <h2>What the job involves</h2>
      <ul className="prose-list">
        <li>Collecting ready orders from the branch counter and checking them before you leave</li>
        <li>Delivering safely and on time, and calling the customer when you arrive</li>
        <li>Collecting payment for cash-on-delivery orders</li>
      </ul>

      {branches.length ? (
        <>
          <h2>Where you collect orders</h2>
          {branches.map((branch) => (
            <p key={branch.id}><strong>{branch.name}</strong>{branch.address ? ` · ${branch.address}` : ""}</p>
          ))}
          {open && close ? <p>Branches are open daily from {open} to {close}. We will agree your shifts with you.</p> : null}
        </>
      ) : null}

      <h2>How to apply</h2>
      <p>
        Call us or send an email with your full name, phone number, the area you live in, whether you have your own motorbike,
        and the branch closest to you. The email button below fills in a short template for you. We will talk you through shifts
        and pay before you start.
      </p>
      <ContactActions config={config} subject="Rider application" body={APPLICATION_TEMPLATE} />
    </StaticPage>
  );
}
