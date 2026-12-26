"use client";

import { useCallback, useState } from "react";
import { Mail, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { adminAPI, ApiRequestError } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import type { Application } from "@/lib/types/admin";
import { Card, CardHeader, Select } from "./ui/primitives";
import { EmptyState, ErrorState, TableSkeleton } from "./ui/states";
import { Pagination, TableWrap, Td, Th, Tr } from "./ui/DataTable";
import { APPLICATION_STATUSES, useDateFormat, useStatusMeta } from "./status";
import { useAdminQuery } from "./useAdminQuery";

const PAGE_SIZE = 10;

/** Inline status control. Writing the status was impossible before this — the
 *  panel could list applications but never act on one. */
function StatusControl({
  application,
  onChanged,
  fullWidth = false,
}: {
  application: Application;
  onChanged: (updated: Application["status"]) => void;
  /** Stretch across the card in the phone layout. */
  fullWidth?: boolean;
}) {
  const t = useTranslations("admin.applications");
  const statusMeta = useStatusMeta();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  const handleChange = async (next: Application["status"]) => {
    if (next === application.status) return;

    const previous = application.status;
    setSaving(true);
    setFailed(null);
    // Optimistic: the row updates immediately, and reverts below if the write
    // is rejected. Waiting on the round trip made the select feel broken.
    onChanged(next);

    try {
      await adminAPI.updateApplicationStatus(application.id, next);
    } catch (error) {
      onChanged(previous);
      setFailed(
        error instanceof ApiRequestError ? error.message : t("saveFailed")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-1", fullWidth ? "items-stretch" : "items-start")}>
      <Select
        aria-label={t("statusFor", { name: application.name })}
        value={application.status}
        disabled={saving}
        onChange={(event) => handleChange(event.target.value as Application["status"])}
        className={cn(fullWidth ? "h-11 w-full" : "h-8 text-[13px] w-36")}
      >
        {APPLICATION_STATUSES.map((status) => (
          <option key={status} value={status}>
            {statusMeta(status).label}
          </option>
        ))}
      </Select>
      {failed && (
        <span className={cn("text-[11px] text-red-700", !fullWidth && "max-w-36")} role="alert">
          {failed}
        </span>
      )}
    </div>
  );
}

/** "16 лет · Ош"; nothing for applications sent before the form asked. */
function AgeAndCity({ application }: { application: Application }) {
  const t = useTranslations("admin.applications");
  const parts = [
    application.age != null && t("age", { age: application.age }),
    application.city,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return <p className="text-[13px] text-slate-600 break-words">{parts.join(" · ")}</p>;
}

export function ApplicationsTable() {
  const t = useTranslations("admin.applications");
  const statusMeta = useStatusMeta();
  const { formatDate } = useDateFormat();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("");

  const { data, error, isLoading, reload, setData } = useAdminQuery(
    useCallback(
      () => adminAPI.getApplications(page, PAGE_SIZE, statusFilter || undefined),
      [page, statusFilter]
    )
  );

  const applyLocalStatus = useCallback(
    (id: string, status: Application["status"]) => {
      setData((current) =>
        current
          ? {
              ...current,
              applications: current.applications.map((application) =>
                application.id === id ? { ...application, status } : application
              ),
            }
          : current
      );
    },
    [setData]
  );

  const applications = data?.applications ?? [];

  return (
    <Card>
      <CardHeader
        title={t("title")}
        description={t("description")}
        action={
          <Select
            aria-label={t("filterAria")}
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              // A filter change reshuffles the result set, so page 3 of the old
              // filter is meaningless against the new one.
              setPage(1);
            }}
            className="h-9 text-[13px] w-full sm:w-40"
          >
            <option value="">{t("allStatuses")}</option>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusMeta(status).label}
              </option>
            ))}
          </Select>
        }
      />

      {isLoading && <TableSkeleton rows={PAGE_SIZE} columns={5} />}

      {!isLoading && error && (
        <ErrorState message={error.message} code={error.code} onRetry={reload} />
      )}

      {!isLoading && !error && applications.length === 0 && (
        <EmptyState
          title={statusFilter ? t("emptyFilteredTitle") : t("emptyTitle")}
          description={
            statusFilter ? t("emptyFilteredDescription") : t("emptyDescription")
          }
        />
      )}

      {!isLoading && !error && applications.length > 0 && (
        <>
          {/* Phones: one card per application. Five columns do not fit in
              360px, and a sideways-scrolling table hides the status control
              off-screen, which is the one thing the operator came to change. */}
          <ul className="md:hidden divide-y divide-dark-border">
            {applications.map((application) => (
              <li key={application.id} className="px-4 py-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-medium text-slate-900 break-words">
                    {application.name}
                  </p>
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums pt-0.5">
                    {formatDate(application.createdAt)}
                  </span>
                </div>

                <AgeAndCity application={application} />

                <p className="text-[13px] text-slate-600">
                  <span className="text-slate-500">{t("columns.programme")}: </span>
                  {application.course?.title ?? application.program}
                </p>

                {application.message && (
                  <p className="text-[13px] text-slate-500 whitespace-pre-line break-words line-clamp-4">
                    {application.message}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${application.email}`}
                    className="inline-flex items-center gap-1.5 min-h-10 max-w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 hover:text-green-700 hover:border-green-200 transition-colors"
                  >
                    <Mail size={14} className="text-slate-500 shrink-0" aria-hidden="true" />
                    <span className="truncate">{application.email}</span>
                  </a>
                  {application.phone && (
                    <a
                      href={`tel:${application.phone}`}
                      className="inline-flex items-center gap-1.5 min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 hover:text-green-700 hover:border-green-200 transition-colors"
                    >
                      <Phone size={14} className="text-slate-500 shrink-0" aria-hidden="true" />
                      {application.phone}
                    </a>
                  )}
                </div>

                <StatusControl
                  application={application}
                  fullWidth
                  onChanged={(status) => applyLocalStatus(application.id, status)}
                />
              </li>
            ))}
          </ul>

          <TableWrap className="hidden md:block">
            <thead>
              <tr>
                <Th>{t("columns.applicant")}</Th>
                <Th>{t("columns.contact")}</Th>
                <Th>{t("columns.programme")}</Th>
                <Th>{t("columns.submitted")}</Th>
                <Th>{t("columns.status")}</Th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <Tr key={application.id}>
                  <Td>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {application.name}
                      </p>
                      <AgeAndCity application={application} />
                      {application.message && (
                        <p
                          className="text-[13px] text-slate-500 truncate max-w-xs"
                          title={application.message}
                        >
                          {application.message}
                        </p>
                      )}
                    </div>
                  </Td>

                  <Td>
                    <div className="space-y-0.5">
                      <a
                        href={`mailto:${application.email}`}
                        className="flex items-center gap-1.5 text-[13px] text-slate-600 hover:text-green-700 transition-colors"
                      >
                        <Mail size={13} className="text-slate-500 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[14rem]">{application.email}</span>
                      </a>
                      {application.phone && (
                        <a
                          href={`tel:${application.phone}`}
                          className="flex items-center gap-1.5 text-[13px] text-slate-600 hover:text-green-700 transition-colors"
                        >
                          <Phone size={13} className="text-slate-500 shrink-0" aria-hidden="true" />
                          {application.phone}
                        </a>
                      )}
                    </div>
                  </Td>

                  <Td>
                    <span className="text-slate-600">
                      {application.course?.title ?? application.program}
                    </span>
                  </Td>

                  <Td className="text-slate-500 whitespace-nowrap tabular-nums">
                    {formatDate(application.createdAt)}
                  </Td>

                  <Td>
                    <StatusControl
                      application={application}
                      onChanged={(status) => applyLocalStatus(application.id, status)}
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>

          {data?.pagination && (
            <Pagination pagination={data.pagination} onPageChange={setPage} />
          )}
        </>
      )}
    </Card>
  );
}
