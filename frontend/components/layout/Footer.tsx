"use client";

import { useTranslations } from "next-intl";
import { Mail, MapPin, Phone } from "lucide-react";
import { ITAdisLogo } from "@/components/ui/ITAdisLogo";
import { Link } from "@/i18n/navigation";
import { TECHNOLOGIES } from "@/lib/tech-data";
import {
  BRANCH_2GIS_MAIN,
  BRANCH_2GIS_SECOND,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
  SOCIAL_INSTAGRAM,
} from "@/lib/contact";

/**
 * Social profiles. `href` is what decides whether an icon renders at all —
 * the icons used to all point at "#", which scrolled the visitor to the top
 * of the page and read as a broken link. Fill in a URL to bring one back.
 */
const SOCIAL_ICONS: { label: string; path: string; href?: string }[] = [
  { label: "GitHub",    href: undefined, path: "M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" },
  { label: "X",         href: undefined, path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.74l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" },
  { label: "LinkedIn",  href: undefined, path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
  { label: "Instagram", href: SOCIAL_INSTAGRAM, path: "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" },
];

export function Footer() {
  const t = useTranslations("footer");

  const tTech = useTranslations("tech");

  // Every entry leads somewhere real. Programmes open their own page; the
  // rest are sections of the home page, linked as "/#id" so they also work
  // from a /tech/* page, where the footer is shown too. (The old columns
  // listed Careers, Blog, Press and legal pages that did not exist, all
  // pointing at "#".)
  const anchor = (id: string) => ({ pathname: "/", hash: id });
  const COLUMNS = [
    {
      title: t("headings.programs"),
      links: TECHNOLOGIES.map((tech) => ({
        label: tTech(`items.${tech.key}.name` as "items.python.name"),
        href: `/tech/${tech.slug}`,
      })),
    },
    {
      title: t("headings.school"),
      links: [
        { label: t("links.about"),    href: anchor("about") },
        { label: t("links.journey"),  href: anchor("how") },
        { label: t("links.teachers"), href: anchor("teachers") },
        { label: t("links.reviews"),  href: anchor("reviews") },
      ],
    },
    {
      title: t("headings.help"),
      links: [
        { label: t("links.faq"),     href: anchor("faq") },
        { label: t("links.contact"), href: anchor("contact") },
      ],
    },
  ];

  return (
    <footer className="relative bg-white border-t border-slate-200 overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" aria-hidden="true" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full opacity-5 blur-3xl" style={{ background: "radial-gradient(circle, #22c55e, transparent)" }} aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-10 mb-14">
          {/* Brand */}
          <div className="col-span-2 flex flex-col gap-5">
            {/* The full stacked lockup, tagline included — the footer is the
                one place with the vertical room for it, and it matches the
                mark people already know from the school's social profiles.
                The navbar carries the horizontal version of the same logo. */}
            <div className="relative self-start">
              <div
                className="absolute -inset-6 bg-green-600 blur-3xl opacity-10 rounded-full"
                aria-hidden="true"
              />
              <ITAdisLogo width={132} showTagline className="relative" />
            </div>
            <p className="text-slate-600 text-sm leading-relaxed max-w-xs">{t("tagline")}</p>

            {/* Contact details — the fastest way to reach the school, so they
                sit in the brand column rather than buried in a link list. */}
            <ul className="flex flex-col gap-2.5">
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2.5 text-sm text-slate-600 hover:text-green-700 transition-colors focus:outline-none focus:text-green-700"
                >
                  <Mail size={15} className="text-green-700 shrink-0" aria-hidden="true" />
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <a href={`tel:${CONTACT_PHONE_HREF}`}
                  className="inline-flex items-center gap-2.5 text-sm text-slate-600 hover:text-green-700 transition-colors focus:outline-none focus:text-green-700"
                >
                  <Phone size={15} className="text-green-700 shrink-0" aria-hidden="true" />
                  {CONTACT_PHONE}
                </a>
              </li>
              <li>
                <a href={BRANCH_2GIS_MAIN} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-sm text-slate-600 hover:text-green-700 transition-colors focus:outline-none focus:text-green-700"
                >
                  <MapPin size={15} className="text-green-700 shrink-0" aria-hidden="true" />
                  {t("branch1")}
                </a>
              </li>
              <li>
                <a href={BRANCH_2GIS_SECOND} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-sm text-slate-600 hover:text-green-700 transition-colors focus:outline-none focus:text-green-700"
                >
                  <MapPin size={15} className="text-green-700 shrink-0" aria-hidden="true" />
                  {t("branch2")}
                </a>
              </li>
            </ul>

            <div className="flex gap-3">
              {SOCIAL_ICONS.filter((s) => s.href).map(({ label, path, href }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="w-9 h-9 rounded-xl glass border border-slate-200 flex items-center justify-center text-green-700 hover:text-green-700 hover:border-green-200 transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-green-600/40"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width={16} height={16} aria-hidden="true">
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h4 className="font-semibold text-slate-900 text-sm mb-4">{column.title}</h4>
              <ul className="flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-slate-500 hover:text-green-700 transition-colors duration-200 focus:outline-none focus:text-green-700">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">© {new Date().getFullYear()} IT ADIS. {t("copyright")}</p>
          <p className="text-xs text-slate-500">Built with ❤️ and <span className="text-green-700">{t("energy")}</span></p>
        </div>
      </div>
    </footer>
  );
}
