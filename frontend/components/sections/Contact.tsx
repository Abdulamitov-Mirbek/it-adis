"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Mail, MapPin, Phone, CheckCircle2 } from "lucide-react";
import { SparkleButton } from "@/components/ui/SparkleButton";
import { cn } from "@/lib/utils";
import { api, ApiError } from "@/lib/api";
import { BranchMap } from "@/components/sections/BranchMap";
import { branchMapUrl } from "@/lib/branches";
import { useBranches } from "@/lib/useBranches";
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from "@/lib/contact";

type Field = "name" | "email" | "age" | "city";

/** Top to bottom, so the first invalid one gets the focus. */
const CHECKED_FIELDS: Field[] = ["name", "email", "age", "city"];

const AGE_MIN = 5;
const AGE_MAX = 100;

const EMPTY_FORM = {
  name: "", email: "", phone: "", age: "", city: "", program: "", programOther: "", message: "",
};

/** Select value for "I'll write my own"; never sent to the server as is. */
const OTHER = "__other__";

/** Same limits as the server (lib/server/applications.ts), so a visitor sees
 *  the problem next to the field instead of a rejected request. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

gsap.registerPlugin(ScrollTrigger);

export function Contact() {
  const t          = useTranslations("contact");
  const branches   = useBranches();
  const sectionRef = useRef<HTMLElement>(null);
  const leftRef    = useRef<HTMLDivElement>(null);
  const rightRef   = useRef<HTMLDivElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [programs, setPrograms] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const courses = await api.getCourses();
        const programNames = courses
          .filter(course => course.isActive)
          .sort((a, b) => a.order - b.order)
          .map(course => course.title);
        setPrograms(programNames);
      } catch (err) {
        console.error('Failed to fetch programs:', err);
        // Fallback to hardcoded programs
        setPrograms([
          "Python Development",
          "JavaScript & TypeScript",
          "Frontend Development",
          "Vibe Coding",
          "Flutter & Mobile Development",
        ]);
      }
    };

    fetchPrograms();
  }, []);

  useEffect(() => {
    if (!sectionRef.current) return;
    gsap.fromTo(leftRef.current, { x: -60, opacity: 0 }, {
      x: 0, opacity: 1, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: sectionRef.current, start: "top 75%" },
    });
    gsap.fromTo(rightRef.current, { x: 60, opacity: 0 }, {
      x: 0, opacity: 1, duration: 0.9, ease: "power3.out", delay: 0.15,
      scrollTrigger: { trigger: sectionRef.current, start: "top 75%" },
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    // The visitor is fixing this field: drop its message right away.
    setFieldErrors((errs) => ({ ...errs, [e.target.name]: undefined }));
  };

  const validate = (): Partial<Record<Field, string>> => {
    const errs: Partial<Record<Field, string>> = {};
    if (form.name.trim().length < 2) errs.name = t("form.errName");
    if (!EMAIL_RE.test(form.email.trim())) errs.email = t("form.errEmail");
    const age = Number(form.age);
    if (!/^\d+$/.test(form.age.trim()) || age < AGE_MIN || age > AGE_MAX) {
      errs.age = t("form.errAge", { min: AGE_MIN, max: AGE_MAX });
    }
    if (form.city.trim().length < 2) errs.city = t("form.errCity");
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // The form is noValidate so every browser behaves the same (iOS Safari let
    // an unchosen program through); the checks run here instead.
    const errs = validate();
    setFieldErrors(errs);
    const firstInvalid = CHECKED_FIELDS.find((k) => errs[k]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setLoading(true);
    try {
      // Programme is optional: a course from the list, the visitor's own
      // words, or nothing at all (the server stores "Не выбрано").
      const program = form.program === OTHER ? form.programOther.trim() : form.program;
      await api.submitApplication({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        age: Number(form.age),
        city: form.city.trim(),
        program,
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm(EMPTY_FORM);
    } catch (err) {
      // Never show the raw server response: it is English JSON meant for
      // developers. The detail stays in the console.
      const tooMany = err instanceof ApiError && err.status === 429;
      setError(t(tooMany ? "form.errTooMany" : "form.errGeneric", { phone: CONTACT_PHONE }));
      console.error('Application submission failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-green-200 focus:bg-slate-100 transition-all";

  return (
    <section ref={sectionRef} id="contact" className="relative section-padding bg-white overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" aria-hidden="true" />
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full opacity-10 blur-3xl"
          style={{ background: "radial-gradient(circle, #22c55e, transparent 70%)" }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16">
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

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Info */}
          <div ref={leftRef} className="flex flex-col gap-8">
            <div className="flex flex-col gap-5">
              {[
                { Icon: Mail,   label: t("email"),   value: t("emailVal"),   sub: t("emailSub"),   href: `mailto:${CONTACT_EMAIL}` },
                { Icon: Phone,  label: t("phone"),   value: t("phoneVal"),   sub: t("phoneSub"),   href: `tel:${CONTACT_PHONE_HREF}` },
                ...(branches.length > 0
                  ? [{
                      Icon: MapPin,
                      label: t("address"),
                      value: [...new Set(branches.map((branch) => branch.city))].join(", "),
                      sub: branches.map((branch) => branch.address).join(" · "),
                      // One branch opens its map; several, the list below.
                      href: branches.length === 1 ? branchMapUrl(branches[0]) : "#branches",
                    }]
                  : []),
              ].map(({ Icon, label, value, sub, href }) => (
                <a
                  key={label}
                  href={href}
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex items-start gap-4 glass border border-slate-200 rounded-2xl p-5 hover:border-green-200 transition-all focus:outline-none focus:ring-2 focus:ring-green-600/40"
                >
                  <div className="p-3 rounded-xl bg-green-50 text-green-700 shrink-0" aria-hidden="true">
                    <Icon size={20} />
                  </div>
                  <div>
                    <div className="text-xs text-green-700 font-medium mb-0.5">{label}</div>
                    <div className="font-semibold text-slate-900">{value}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{sub}</div>
                  </div>
                </a>
              ))}
            </div>

          </div>

          {/* Form */}
          <div ref={rightRef}>
            {submitted ? (
              <div className="glass border border-green-200 rounded-3xl p-12 flex flex-col items-center justify-center gap-5 text-center min-h-[500px]">
                <div className="w-20 h-20 rounded-full bg-green-50 border border-green-200 flex items-center justify-center animate-pulse-green">
                  <CheckCircle2 size={36} className="text-green-700" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">{t("success.title")}</h3>
                <p className="text-slate-600 max-w-sm">{t("success.desc")}</p>
                <button onClick={() => setSubmitted(false)}
                  className="mt-2 px-6 py-3 rounded-xl text-sm font-medium glass border border-green-200 text-green-700 hover:bg-green-50 hover:border-green-300 transition-all focus:outline-none focus:ring-2 focus:ring-green-600/40"
                >
                  {t("success.again")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="glass border border-slate-200 rounded-3xl p-8 flex flex-col gap-5" noValidate>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="name" className="text-sm font-medium text-slate-600">{t("form.name")} *</label>
                    <input id="name" type="text" name="name" value={form.name} onChange={handleChange} required maxLength={100} autoComplete="name"
                      aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? "name-error" : undefined}
                      placeholder={t("form.namePh")} className={cn(inputCls, fieldErrors.name && "border-red-400 bg-red-50")} />
                    {fieldErrors.name && <p id="name-error" className="text-xs text-red-600">{fieldErrors.name}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="email" className="text-sm font-medium text-slate-600">{t("form.email")} *</label>
                    <input id="email" type="email" name="email" value={form.email} onChange={handleChange} required maxLength={254} autoComplete="email"
                      aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "email-error" : undefined}
                      placeholder={t("form.emailPh")} className={cn(inputCls, fieldErrors.email && "border-red-400 bg-red-50")} />
                    {fieldErrors.email && <p id="email-error" className="text-xs text-red-600">{fieldErrors.email}</p>}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="phone" className="text-sm font-medium text-slate-600">{t("form.phone")}</label>
                  <input id="phone" type="tel" name="phone" value={form.phone} onChange={handleChange} maxLength={30} autoComplete="tel" placeholder={t("form.phonePh")} className={inputCls} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="age" className="text-sm font-medium text-slate-600">{t("form.age")} *</label>
                    <input id="age" type="text" inputMode="numeric" name="age" value={form.age} onChange={handleChange} required maxLength={3} autoComplete="off"
                      aria-invalid={!!fieldErrors.age} aria-describedby={fieldErrors.age ? "age-error" : undefined}
                      placeholder={t("form.agePh")} className={cn(inputCls, fieldErrors.age && "border-red-400 bg-red-50")} />
                    {fieldErrors.age && <p id="age-error" className="text-xs text-red-600">{fieldErrors.age}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="city" className="text-sm font-medium text-slate-600">{t("form.city")} *</label>
                    <input id="city" type="text" name="city" value={form.city} onChange={handleChange} required maxLength={100} autoComplete="address-level2"
                      aria-invalid={!!fieldErrors.city} aria-describedby={fieldErrors.city ? "city-error" : undefined}
                      placeholder={t("form.cityPh")} className={cn(inputCls, fieldErrors.city && "border-red-400 bg-red-50")} />
                    {fieldErrors.city && <p id="city-error" className="text-xs text-red-600">{fieldErrors.city}</p>}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="program" className="text-sm font-medium text-slate-600">
                    {t("form.program")} <span className="text-slate-400 font-normal">({t("form.optional")})</span>
                  </label>
                  <select id="program" name="program" value={form.program} onChange={handleChange}
                    className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-green-200 transition-all appearance-none"
                  >
                    <option value="">{t("form.programPh")}</option>
                    {programs.map((p) => <option key={p} value={p}>{p}</option>)}
                    <option value={OTHER}>{t("form.programOther")}</option>
                  </select>
                  {form.program === OTHER && (
                    <input id="programOther" type="text" name="programOther" value={form.programOther} onChange={handleChange}
                      maxLength={100} autoFocus aria-label={t("form.programOther")}
                      placeholder={t("form.programOtherPh")} className={inputCls} />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="message" className="text-sm font-medium text-slate-600">{t("form.message")}</label>
                  <textarea id="message" name="message" value={form.message} onChange={handleChange} rows={4} maxLength={2000}
                    placeholder={t("form.messagePh")}
                    className={cn(inputCls, "resize-none")}
                  />
                </div>

                <SparkleButton type="submit" disabled={loading} className="py-4 text-base w-full justify-center">
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : t("form.submit")}
                </SparkleButton>

                {error && (
                  <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <p className="text-xs text-center text-slate-600">{t("form.privacy")}</p>
              </form>
            )}
          </div>
        </div>

        <BranchMap branches={branches} />
      </div>
    </section>
  );
}
