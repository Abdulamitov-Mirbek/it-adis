"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, MapPin, Navigation, Phone } from "lucide-react";
import { branchMapUrl, type Branch } from "@/lib/branches";

/**
 * The school's branches: a map of the selected one and a card for each.
 *
 * The list is edited in the admin. OSM is used for the inline frame because it
 * needs no API key; the 2GIS link is kept alongside it since that is what
 * people here actually navigate with. A branch without coordinates still gets
 * its card, just no inline map.
 */
/** Half-width of the embed viewport, in degrees — roughly a 500 m box. */
const SPAN_LON = 0.006;
const SPAN_LAT = 0.003;

function embedUrl(lat: number, lon: number) {
  const bbox = [lon - SPAN_LON, lat - SPAN_LAT, lon + SPAN_LON, lat + SPAN_LAT].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
}

function directionsUrl(branch: Branch) {
  const destination =
    branch.lat !== null && branch.lon !== null
      ? `${branch.lat},${branch.lon}`
      : encodeURIComponent(`${branch.city}, ${branch.address}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

export function BranchMap({ branches }: { branches: Branch[] }) {
  const t = useTranslations("contact.map");
  const [selected, setSelected] = useState<string | null>(null);

  if (branches.length === 0) return null;

  // Falls back to the first one when nothing is picked yet, or when the picked
  // id is gone after the list has loaded.
  const branch = branches.find((b) => b.id === selected) ?? branches[0];

  return (
    <div id="branches" className="mt-16 scroll-mt-28">
      <div className="flex flex-col gap-2 mb-7">
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{t("title")}</h3>
        <p className="text-slate-600 text-sm sm:text-base">{t("subtitle")}</p>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
        {/* Map */}
        <div className="glass border border-slate-200 rounded-3xl overflow-hidden relative h-[300px] sm:h-[420px]">
          {branch.lat !== null && branch.lon !== null ? (
            <iframe
              key={branch.id}
              title={`${branch.city}, ${branch.address}`}
              src={embedUrl(branch.lat, branch.lon)}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <a
              href={branchMapUrl(branch)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-50 text-slate-700 hover:text-green-700 transition-colors"
            >
              <MapPin size={32} className="text-green-700" aria-hidden="true" />
              <span className="font-semibold">
                {branch.city}, {branch.address}
              </span>
            </a>
          )}
          <div
            className="absolute inset-0 pointer-events-none rounded-3xl ring-1 ring-inset ring-slate-900/5"
            aria-hidden="true"
          />
        </div>

        {/* Branch picker */}
        <div className="flex flex-col gap-4 lg:max-h-[420px] lg:overflow-y-auto lg:p-1 lg:-m-1" data-lenis-prevent={branches.length > 2 || undefined}>
          {branches.map((b) => {
            const isActive = b.id === branch.id;
            return (
              <div
                key={b.id}
                className={`glass rounded-2xl p-5 flex flex-col gap-3 transition-all duration-300 border ${
                  isActive
                    ? "border-green-300 bg-green-50 ring-1 ring-green-600/15"
                    : "border-slate-200 hover:border-green-200"
                }`}
              >
                {/* Selecting a branch is the card's own control rather than a
                    click handler on the wrapper, so the 2GIS and directions
                    links below stay independently focusable. */}
                <button
                  type="button"
                  onClick={() => setSelected(b.id)}
                  aria-pressed={isActive}
                  className="flex items-start gap-3 text-left rounded-xl focus:outline-none focus:ring-2 focus:ring-green-600/40"
                >
                  <span
                    className={`p-2.5 rounded-xl shrink-0 ${
                      isActive ? "bg-green-100 text-green-700" : "bg-green-50 text-green-700"
                    }`}
                    aria-hidden="true"
                  >
                    <MapPin size={18} />
                  </span>
                  <span className="block">
                    <span className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                      {b.name ?? b.city}
                      {isActive && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse-green"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="block text-sm text-slate-600 mt-0.5">
                      {b.name ? `${b.city}, ${b.address}` : b.address}
                    </span>
                  </span>
                </button>

                <div className="flex flex-wrap gap-2">
                  {b.mapUrl && <a
                    href={b.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 hover:text-slate-900 transition-all focus:outline-none focus:ring-2 focus:ring-green-600/40"
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    {t("open")}
                  </a>}
                  {b.phone && (
                    <a
                      href={`tel:${b.phone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-600 hover:border-green-200 hover:text-green-700 transition-all focus:outline-none focus:ring-2 focus:ring-green-600/40"
                    >
                      <Phone size={13} aria-hidden="true" />
                      {b.phone}
                    </a>
                  )}
                  <a
                    href={directionsUrl(b)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-600 hover:border-green-200 hover:text-green-700 transition-all focus:outline-none focus:ring-2 focus:ring-green-600/40"
                  >
                    <Navigation size={13} aria-hidden="true" />
                    {t("directions")}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
