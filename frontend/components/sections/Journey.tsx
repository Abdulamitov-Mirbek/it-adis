"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Briefcase, MessagesSquare, Send, Users } from "lucide-react";
import { SparkleButton } from "@/components/ui/SparkleButton";

/**
 * "How it works": the path from a first request to a finished portfolio.
 *
 * Every step describes something the school already does elsewhere on the
 * page (the application form, the call back, mentors, the portfolio promise
 * in About), so the section adds clarity without adding new claims.
 */
const STEP_ICONS = [Send, MessagesSquare, Users, Briefcase];

export function Journey() {
  const t = useTranslations("journey");

  return (
    <section id="how" className="relative section-padding bg-slate-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-green-200 text-green-700 text-sm font-medium mb-5 shadow-soft">
            <span className="w-2 h-2 rounded-full bg-green-600" aria-hidden="true" />
            {t("badge")}
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-bold mb-4 text-slate-900">
            {t("title1")} <span className="gradient-text">{t("titleGreen")}</span>
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">{t("subtitle")}</p>
        </div>

        <ol className="relative grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* The thread that ties the steps together on wide screens. It runs
              through the centre of the number badges, behind the cards. */}
          <div
            className="hidden lg:block absolute top-[2.75rem] left-[12.5%] right-[12.5%] h-px border-t-2 border-dashed border-green-200"
            aria-hidden="true"
          />

          {STEP_ICONS.map((Icon, i) => (
            <li
              key={i}
              className="relative flex gap-4 sm:flex-col sm:items-center sm:text-center bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-lg hover:border-green-200 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="relative shrink-0">
                <span className="grid place-items-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-green-600 to-emerald-500 text-white shadow-md shadow-green-600/20">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="absolute -top-2 -right-2 grid place-items-center w-6 h-6 rounded-full bg-white border border-green-200 text-[11px] font-bold text-green-700">
                  {i + 1}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t(`steps.${i}.title` as "steps.0.title")}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {t(`steps.${i}.desc` as "steps.0.desc")}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex justify-center mt-10 sm:mt-14">
          <SparkleButton
            onClick={() => document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" })}
            className="px-8 py-4 text-base"
          >
            {t("cta")}
            <ArrowRight size={18} aria-hidden="true" />
          </SparkleButton>
        </div>
      </div>
    </section>
  );
}
