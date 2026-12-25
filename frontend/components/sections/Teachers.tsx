"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { api, type Teacher } from "@/lib/api";

gsap.registerPlugin(ScrollTrigger);

/**
 * The roster now comes from the database so the admin panel can manage it.
 *
 * It used to be a hardcoded array here, which meant the teachers table and its
 * whole admin API existed but nothing on the site ever read them — adding a
 * mentor through the panel appeared to work and changed nothing.
 */


export function Teachers() {
  const t = useTranslations("teachers");
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const cardsRef   = useRef<HTMLDivElement>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .getTeachers()
      .then((rows) => {
        if (!cancelled) setTeachers(rows);
      })
      .catch((err) => {
        // The route serves FALLBACK_TEACHERS when the backend is unreachable,
        // so reaching here means the request itself failed. Rendering nothing
        // is better than an error box in the middle of a marketing page.
        console.error("Failed to fetch teachers:", err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    gsap.fromTo(headingRef.current, { y: 40, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: headingRef.current, start: "top 85%" },
    });
    if (cardsRef.current && teachers.length > 0) {
      gsap.fromTo(Array.from(cardsRef.current.children), { y: 60, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.7, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: cardsRef.current, start: "top 85%" },
      });
    }
    // Re-runs once the roster arrives: on the first pass the grid is empty, so
    // there are no children to stagger and the cards would stay at opacity 0.
  }, [teachers.length]);

  return (
    <section ref={sectionRef} id="teachers" className="relative section-padding bg-white overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" aria-hidden="true" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[200px] font-black text-slate-900/5 select-none pointer-events-none whitespace-nowrap" aria-hidden="true">TEAM</div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div ref={headingRef} className="text-center mb-10 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-green-200 text-green-700 text-sm font-medium mb-5">
            <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse" aria-hidden="true" />
            {t("badge")}
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-bold mb-4">
            {t("title1")}{" "}
            <span className="gradient-text">{t("titleGreen")}</span>
          </h2>
          <p className="text-slate-600 text-lg max-w-xl mx-auto">{t("subtitle")}</p>
        </div>

        {/* Two columns on phones, four on desktop. Flex-wrap rather than a grid
            so a short last row is centred instead of leaving a hole: seven
            mentors sit as 4 + 3 on desktop. Each card is full height so the
            rows line up. */}
        <div ref={cardsRef} className="flex flex-wrap justify-center gap-3 sm:gap-6">
          {teachers.map((teacher) => (
            <article key={teacher.name}
              className="group relative flex flex-col w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)] bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm hover:shadow-lg hover:border-green-200 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                <div className="relative mb-3 sm:mb-5">
                  <div className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-gradient-to-br ${teacher.color} flex items-center justify-center font-display text-xl sm:text-2xl font-bold text-white shadow-lg`}>
                    {teacher.photoUrl ? (
                      // Plain <img>: next/image would need the Supabase storage
                      // host in remotePatterns, and the bucket URL is set per
                      // deployment rather than at build time.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={teacher.photoUrl}
                        alt={teacher.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      teacher.initials
                    )}
                  </div>
                  {/* "Teaching now" dot, pinned to the avatar's corner. */}
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-green-500 border-[3px] border-white" aria-hidden="true" />
                </div>

                <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg leading-tight mb-1 group-hover:text-green-700 transition-colors">{teacher.name}</h3>
                <p className="text-green-700 text-[11px] sm:text-xs font-semibold leading-snug mb-2 sm:mb-3">{teacher.role}</p>
              </div>

              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-3 sm:mb-5 line-clamp-4 sm:line-clamp-none text-center sm:text-left">{teacher.bio}</p>

              {/* mt-auto pins the tags to the bottom so every card in a row
                  ends on the same line, whatever the bio length. */}
              <div className="mt-auto flex flex-wrap justify-center sm:justify-start gap-1 sm:gap-1.5">
                {teacher.tags.map((tag) => (
                  <span key={tag} className="text-[10px] sm:text-xs px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg bg-green-50 text-green-700 border border-green-100">{tag}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
