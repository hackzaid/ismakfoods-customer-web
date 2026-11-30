import Link from "next/link";
import type { AppConfig } from "@/lib/api";
import { formatTime } from "@/lib/format";
import { NewsletterForm } from "./newsletter";

export function SiteFooter({ config }: { config: AppConfig | null }) {
  const name = config?.restaurantName ?? "Ismak Foods";
  const open = formatTime(config?.openTime);
  const close = formatTime(config?.closeTime);
  const hours = open && close ? `Open daily, ${open} to ${close}` : null;
  const year = new Date().getFullYear();
  const methods = [
    config?.digitalPayment ? "mobile money" : null,
    config?.digitalPayment ? "card" : null,
    config?.cashOnDelivery ? "cash on delivery" : null
  ].filter(Boolean) as string[];
  const payments = methods.length > 1 ? `${methods.slice(0, -1).join(", ")} and ${methods[methods.length - 1]}` : methods[0] ?? "";
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__cols">
          <div className="site-footer__col">
            <h2>{name}</h2>
            <p>Fresh and fast meals from our Kampala kitchens.</p>
            <NewsletterForm />
          </div>
          <div className="site-footer__col">
            <h2>Visit us</h2>
            {hours ? <p>{hours}</p> : null}
            <Link href="/contact">Find a branch</Link>
            <Link href="/menu">See the menu</Link>
          </div>
          <div className="site-footer__col">
            <h2>Work with us</h2>
            <Link href="/riders">Become a rider</Link>
            <Link href="/catering">Catering and events</Link>
            <Link href="/careers">Careers</Link>
          </div>
          <div className="site-footer__col">
            <h2>Help</h2>
            {config?.phone ? <a href={`tel:${config.phone.replace(/\s+/g, "")}`}>Call {config.phone}</a> : null}
            <Link href="/contact">Contact us</Link>
            <Link href="/refunds">Refund policy</Link>
          </div>
          <div className="site-footer__col">
            <h2>Legal</h2>
            <Link href="/terms">Terms of service</Link>
            <Link href="/privacy">Privacy policy</Link>
          </div>
        </div>
        <div className="site-footer__bottom">
          <p>© {year} {name}. All rights reserved.</p>
          {payments ? <p>We accept {payments}.</p> : null}
        </div>
      </div>
    </footer>
  );
}
