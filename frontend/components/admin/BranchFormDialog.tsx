"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { adminAPI, ApiRequestError } from "@/lib/admin-api";
import { parseCoordinates, type Branch } from "@/lib/branches";
import { Button, Field, Input } from "./ui/primitives";

interface FormState {
  city: string;
  address: string;
  name: string;
  phone: string;
  mapUrl: string;
  coords: string;
  order: string;
  isActive: boolean;
}

function toFormState(branch: Branch | undefined, defaultOrder: number): FormState {
  return {
    city: branch?.city ?? "",
    address: branch?.address ?? "",
    name: branch?.name ?? "",
    phone: branch?.phone ?? "",
    mapUrl: branch?.mapUrl ?? "",
    coords:
      branch && branch.lat !== null && branch.lon !== null ? `${branch.lat}, ${branch.lon}` : "",
    order: String(branch?.order ?? defaultOrder),
    isActive: branch?.isActive ?? true,
  };
}

/** Create or edit a branch. */
export function BranchFormDialog({
  open,
  branch,
  defaultOrder,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  /** Omit to create a new branch. */
  branch?: Branch;
  defaultOrder: number;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.branchForm");
  const isEdit = Boolean(branch);

  const [form, setForm] = useState<FormState>(() => toFormState(branch, defaultOrder));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const mapUrl = form.mapUrl.trim();
    if (mapUrl && !/^https?:\/\//i.test(mapUrl)) {
      setError(t("urlInvalid"));
      return;
    }

    // A full 2GIS link already contains the coordinates, so an empty field is
    // filled from it when possible.
    const coords = parseCoordinates(form.coords.trim() || mapUrl);
    if (form.coords.trim() && !coords) {
      setError(t("coordsInvalid"));
      return;
    }

    const payload: Partial<Branch> = {
      city: form.city.trim(),
      address: form.address.trim(),
      name: form.name.trim() || null,
      phone: form.phone.trim() || null,
      mapUrl: mapUrl || null,
      lat: coords?.lat ?? null,
      lon: coords?.lon ?? null,
      order: Math.trunc(Number(form.order)) || 0,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (branch) await adminAPI.updateBranch(branch.id, payload);
      else await adminAPI.createBranch(payload);
      onSaved();
      onOpenChange(false);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content
          // Full screen on phones, a centred dialog from `sm` up — the same
          // frame as the mentor form.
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
              <Field label={t("city")} htmlFor="branch-city" required>
                <Input
                  id="branch-city"
                  value={form.city}
                  onChange={(event) => set("city", event.target.value)}
                  placeholder={t("cityPlaceholder")}
                  minLength={2}
                  maxLength={80}
                  required
                />
              </Field>
              <Field label={t("address")} htmlFor="branch-address" required>
                <Input
                  id="branch-address"
                  value={form.address}
                  onChange={(event) => set("address", event.target.value)}
                  placeholder={t("addressPlaceholder")}
                  minLength={2}
                  maxLength={200}
                  required
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("name")} htmlFor="branch-name" hint={t("nameHint")}>
                <Input
                  id="branch-name"
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  placeholder={t("namePlaceholder")}
                  maxLength={80}
                />
              </Field>
              <Field label={t("phone")} htmlFor="branch-phone" hint={t("phoneHint")}>
                <Input
                  id="branch-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) => set("phone", event.target.value)}
                  placeholder="+996 700 000 000"
                  maxLength={60}
                />
              </Field>
            </div>

            <Field label={t("mapUrl")} htmlFor="branch-map-url" hint={t("mapUrlHint")}>
              <Input
                id="branch-map-url"
                inputMode="url"
                value={form.mapUrl}
                onChange={(event) => set("mapUrl", event.target.value)}
                placeholder="https://go.2gis.com/…"
                maxLength={1000}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("coords")} htmlFor="branch-coords" hint={t("coordsHint")}>
                <Input
                  id="branch-coords"
                  value={form.coords}
                  onChange={(event) => set("coords", event.target.value)}
                  placeholder="42.880189, 74.588257"
                />
              </Field>
              <Field label={t("order")} htmlFor="branch-order" hint={t("orderHint")}>
                <Input
                  id="branch-order"
                  type="number"
                  value={form.order}
                  onChange={(event) => set("order", event.target.value)}
                />
              </Field>
            </div>

            <label className="flex items-center gap-2 min-h-10 sm:min-h-0 text-[13px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => set("isActive", event.target.checked)}
                className="w-5 h-5 sm:w-4 sm:h-4 rounded border-slate-200 bg-slate-50 text-green-700 focus:ring-green-600/30"
              />
              {t("isActive")}
            </label>

            {error && (
              <p
                className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[13px] text-red-700"
                role="alert"
              >
                {error}
              </p>
            )}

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
