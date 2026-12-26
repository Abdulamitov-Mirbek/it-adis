"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { adminAPI, ApiRequestError } from "@/lib/admin-api";
import type { Course } from "@/lib/types/admin";
import { Button, Field, Input, Select, Textarea } from "./ui/primitives";
import { COURSE_LEVELS, useLevelMeta } from "./status";

/**
 * Create or edit a course.
 *
 * One component serves both. The only real difference is whether a slug
 * already exists, and the slug is the backend identifier, so it is locked once
 * set: editing it would create a second course and orphan every application
 * pointing at the original.
 */

interface FormState {
  slug: string;
  title: string;
  description: string;
  longDesc: string;
  duration: string;
  level: Course["level"];
  price: string;
  order: string;
  tags: string;
  isActive: boolean;
  isFeatured: boolean;
}

const EMPTY: FormState = {
  slug: "",
  title: "",
  description: "",
  longDesc: "",
  duration: "",
  level: "BEGINNER",
  price: "0",
  order: "0",
  tags: "",
  isActive: true,
  isFeatured: false,
};

function toFormState(course: Course): FormState {
  return {
    slug: course.slug,
    title: course.title,
    description: course.description,
    longDesc: course.longDesc ?? "",
    duration: course.duration,
    level: course.level,
    price: String(course.price ?? 0),
    order: String(course.order ?? 0),
    tags: (course.tags ?? []).join(", "),
    isActive: course.isActive,
    isFeatured: course.isFeatured,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CourseFormDialog({
  open,
  course,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  /** Omit to create a new course. */
  course?: Course;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.form");
  const levelMeta = useLevelMeta();
  const isEdit = Boolean(course);
  // Initialised once from props rather than synced in an effect. The parent
  // gives this component a key derived from the course, so switching which
  // course is being edited remounts it with fresh state — which also means a
  // cancelled edit cannot leak its values into the next course opened.
  const [form, setForm] = useState<FormState>(() =>
    course ? toFormState(course) : EMPTY
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const payload: Partial<Course> = {
      title: form.title.trim(),
      description: form.description.trim(),
      longDesc: form.longDesc.trim() || undefined,
      duration: form.duration.trim(),
      level: form.level,
      price: Number(form.price) || 0,
      order: Number(form.order) || 0,
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };

    try {
      if (isEdit && course) {
        await adminAPI.updateCourse(course.slug, payload);
      } else {
        await adminAPI.createCourse({
          ...payload,
          slug: form.slug.trim() || slugify(form.title),
        });
      }
      onSaved();
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof ApiRequestError ? caught.message : t("saveFailed")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content
          // Phones get the whole screen (a centred box with a 1rem margin
          // left a cramped form whose buttons sat under the keyboard); from
          // `sm` up it is the centred dialog it always was.
          className="fixed z-50 inset-0 overflow-y-auto overscroll-contain bg-dark-card shadow-2xl
                     sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2
                     sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:max-h-[calc(100dvh-3rem)]
                     sm:rounded-2xl sm:border sm:border-dark-border"
        >
          <div className="flex items-start justify-between gap-4 px-4 sm:px-6 py-3 sm:py-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4 border-b border-dark-border sticky top-0 bg-dark-card sm:rounded-t-2xl z-10">
            <div className="min-w-0">
              <Dialog.Title className="font-display text-base font-semibold text-slate-900">
                {isEdit ? t("editTitle") : t("newTitle")}
              </Dialog.Title>
              <Dialog.Description className="text-[13px] text-slate-500 mt-0.5">
                {isEdit ? t("editDescription") : t("newDescription")}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="grid place-items-center w-10 h-10 sm:w-8 sm:h-8 -mr-2 sm:mr-0 shrink-0 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                aria-label={t("close")}
              >
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="px-4 sm:px-6 pt-5 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("title")} htmlFor="course-title" required>
                <Input
                  id="course-title"
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder={t("titlePlaceholder")}
                  required
                />
              </Field>

              <Field
                label={t("slug")}
                htmlFor="course-slug"
                hint={isEdit ? t("slugHintEdit") : t("slugHintNew")}
              >
                <Input
                  id="course-slug"
                  value={isEdit ? form.slug : form.slug || slugify(form.title)}
                  onChange={(event) => set("slug", event.target.value)}
                  placeholder={t("slugPlaceholder")}
                  disabled={isEdit}
                />
              </Field>
            </div>

            <Field label={t("shortDescription")} htmlFor="course-description" required>
              <Textarea
                id="course-description"
                value={form.description}
                onChange={(event) => set("description", event.target.value)}
                placeholder={t("shortDescriptionPlaceholder")}
                required
              />
            </Field>

            <Field
              label={t("fullDescription")}
              htmlFor="course-long"
              hint={t("fullDescriptionHint")}
            >
              <Textarea
                id="course-long"
                value={form.longDesc}
                onChange={(event) => set("longDesc", event.target.value)}
                className="min-h-28"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-3">
              <Field label={t("duration")} htmlFor="course-duration" required>
                <Input
                  id="course-duration"
                  value={form.duration}
                  onChange={(event) => set("duration", event.target.value)}
                  placeholder={t("durationPlaceholder")}
                  required
                />
              </Field>

              <Field label={t("level")} htmlFor="course-level">
                <Select
                  id="course-level"
                  value={form.level}
                  onChange={(event) => set("level", event.target.value as Course["level"])}
                >
                  {COURSE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {levelMeta(level).label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={t("price")} htmlFor="course-price" hint={t("priceHint")}>
                <Input
                  id="course-price"
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(event) => set("price", event.target.value)}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label={t("tags")}
                htmlFor="course-tags"
                hint={t("tagsHint")}
              >
                <Input
                  id="course-tags"
                  value={form.tags}
                  onChange={(event) => set("tags", event.target.value)}
                />
              </Field>

              <Field
                label={t("order")}
                htmlFor="course-order"
                hint={t("orderHint")}
              >
                <Input
                  id="course-order"
                  type="number"
                  value={form.order}
                  onChange={(event) => set("order", event.target.value)}
                />
              </Field>
            </div>

            <fieldset className="flex flex-wrap gap-x-6 gap-y-3 pt-1">
              <legend className="sr-only">{t("visibility")}</legend>
              <label className="flex items-center gap-2 min-h-10 sm:min-h-0 text-[13px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) => set("isActive", event.target.checked)}
                  className="w-5 h-5 sm:w-4 sm:h-4 rounded border-slate-200 bg-slate-50 text-green-700 focus:ring-green-600/30"
                />
                {t("isActive")}
              </label>
              <label className="flex items-center gap-2 min-h-10 sm:min-h-0 text-[13px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(event) => set("isFeatured", event.target.checked)}
                  className="w-5 h-5 sm:w-4 sm:h-4 rounded border-slate-200 bg-slate-50 text-green-700 focus:ring-green-600/30"
                />
                {t("isFeatured")}
              </label>
            </fieldset>

            {error && (
              <p
                className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[13px] text-red-700"
                role="alert"
              >
                {error}
              </p>
            )}

            {/* Pinned to the bottom of the scroll box, so Save stays in reach
                however long the form is. */}
            <div className="sticky bottom-0 z-10 flex justify-end gap-2 bg-dark-card border-t border-dark-border -mx-4 sm:-mx-6 px-4 sm:px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5">
              <Dialog.Close asChild>
                <Button type="button" variant="secondary" className="flex-1 sm:flex-none">
                  {t("cancel")}
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="primary" loading={saving} className="flex-1 sm:flex-none">
                {isEdit ? t("save") : t("create")}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
