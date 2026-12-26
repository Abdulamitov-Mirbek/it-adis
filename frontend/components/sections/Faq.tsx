"use client";

import { useTranslations } from "next-intl";
import { MessageCircle, Phone, Plus } from "lucide-react";
import { CONTACT_PHONE, CONTACT_PHONE_HREF, SOCIAL_INSTAGRAM } from "@/lib/contact";

/** Matches the number of entries under `faq.items` in every locale. */
const FAQ_COUNT = 8;

/**
 * Questions people ask before they sign up, each answered from facts the site
 * already states: course levels and durations from the database, the two
 * branches (their addresses live in the admin, so no answer repeats them),
 * working hours, the 24-hour call back. Price is deliberately not
 * quoted — it is sent to the phone instead, so the page never shows a number
 * the school has not confirmed.
 *
 * Native <details> elements: keyboard and screen-reader support for free, and
 * the answers stay in the HTML for search engines, which the FAQPage
 * structured data below also feeds.
 */
export function Faq() {
  const t = useTranslations("faq");

  const items = Array.from({ length: FAQ_COUNT }, (_, i) => ({
    q: t(`items.${i}.q` as "items.0.q"),
    a: t(`items.${i}.a` as "items.0.a", { phone: CONTACT_PHONE }),
  }));

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <section id="faq" className="relative section-padding bg-slate-50 overflow-hidden">
      <script
        type="application/ld+json"
        // Escape "<" so no answer text can ever close the script element.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-10 lg:gap-16 items-start">
          {/* Heading and the way out for questions the list does not cover. */}
          <div className="lg:sticky lg:top-28 flex flex-col gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-green-200 text-green-700 text-sm font-medium mb-5 shadow-soft">
                <span className="w-2 h-2 rounded-full bg-green-600" aria-hidden="true" />
                {t("badge")}
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-bold mb-4 text-slate-900 leading-tight">
                {t("title1")} <span className="gradient-text">{t("titleGreen")}</span>
              </h2>
              <p className="text-lg text-slate-600">{t("subtitle")}</p>
            </div>

            <div className="hidden lg:flex flex-col gap-3 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <p className="font-display font-bold text-slate-900">{t("more")}</p>
              <ContactButtons call={t("call")} write={t("write")} />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {items.map(({ q, a }, i) => (
              <details
                key={i}
                className="group bg-white border border-slate-200 rounded-2xl shadow-sm open:border-green-200 open:shadow-md transition-colors"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-5 sm:px-6 rounded-2xl font-semibold text-slate-900 hover:text-green-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 [&::-webkit-details-marker]:hidden">
                  <span>{q}</span>
                  <span className="grid place-items-center w-8 h-8 shrink-0 rounded-full bg-green-50 border border-green-100 text-green-700 transition-transform duration-300 group-open:rotate-45">
                    <Plus size={16} aria-hidden="true" />
                  </span>
                </summary>
                <p className="px-5 sm:px-6 pb-5 -mt-1 text-sm sm:text-base leading-relaxed text-slate-600">
                  {a}
                </p>
              </details>
            ))}

            {/* On narrow screens the contact card follows the questions. */}
            <div className="lg:hidden flex flex-col gap-3 bg-white border border-slate-200 rounded-2xl p-5 mt-3 shadow-sm">
              <p className="font-display font-bold text-slate-900">{t("more")}</p>
              <ContactButtons call={t("call")} write={t("write")} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactButtons({ call, write }: { call: string; write: string }) {
  return (
    <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
      <a
        href={`tel:${CONTACT_PHONE_HREF}`}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-semibold text-white hover:bg-green-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
      >
        <Phone size={16} aria-hidden="true" />
        {call} · {CONTACT_PHONE}
      </a>
      <a
        href={SOCIAL_INSTAGRAM}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:border-green-200 hover:text-green-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
      >
        <MessageCircle size={16} aria-hidden="true" />
        {write}
      </a>
    </div>
  );
}
