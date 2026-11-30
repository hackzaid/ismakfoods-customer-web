import { Mail, Phone } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getConfig, type AppConfig } from "@/lib/api";
import { StaticPage } from "./static-page";

/** Call and email buttons. The email opens with a subject and a short template so enquiries arrive complete. */
export function ContactActions({ config, subject, body }: { config: AppConfig | null; subject: string; body: string }) {
  if (!config?.phone && !config?.email) {
    return <p>Visit any branch and ask for the manager. <Link className="text-link" href="/contact">See branches</Link></p>;
  }
  return (
    <div className="row gap-md" style={{ flexWrap: "wrap" }}>
      {config.phone ? (
        <a className="btn btn--primary btn--lg" href={`tel:${config.phone.replace(/\s+/g, "")}`}><Phone aria-hidden />Call {config.phone}</a>
      ) : null}
      {config.email ? (
        <a className="btn btn--secondary btn--lg" href={`mailto:${config.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>
          <Mail aria-hidden />Email us
        </a>
      ) : null}
    </div>
  );
}

export async function JoinPage({ title, intro, sections, subject, body = "", draft = true, children }: {
  title: string; intro: string; sections: { heading: string; body: string }[]; subject: string; body?: string; draft?: boolean; children?: ReactNode;
}) {
  const config = await getConfig().catch(() => null);
  return (
    <StaticPage title={title} draft={draft}>
      <p>{intro}</p>
      {sections.map((section) => (
        <div key={section.heading} className="prose">
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
        </div>
      ))}
      {children}
      <h2>Get in touch</h2>
      <ContactActions config={config} subject={subject} body={body} />
    </StaticPage>
  );
}
