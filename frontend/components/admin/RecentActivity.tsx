"use client";

import { useCallback } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { adminAPI } from "@/lib/admin-api";
import { Card, CardHeader, StatusBadge } from "./ui/primitives";
import { EmptyState, ErrorState, Skeleton } from "./ui/states";
import { useDateFormat, useStatusMeta } from "./status";
import { useAdminQuery } from "./useAdminQuery";

/** The latest applications, as a feed — the one thing worth seeing on opening
 *  the panel without navigating anywhere. */
export function RecentActivity() {
  const t = useTranslations("admin.recent");
  const statusMeta = useStatusMeta();
  const { formatDateTime } = useDateFormat();
  const { data, error, isLoading, reload } = useAdminQuery(
    useCallback(() => adminAPI.getRecentActivity(), [])
  );

  const applications = data?.recentApplications ?? [];

  return (
    <Card>
      <CardHeader
        title={t("title")}
        description={t("description")}
        action={
          <Link
            href="/admin/applications"
            className="inline-flex items-center gap-1 min-h-10 sm:min-h-0 text-[13px] font-medium text-green-700 hover:text-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 rounded"
          >
            {t("viewAll")}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        }
      />

      {isLoading && (
        <div className="divide-y divide-dark-border" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-5 py-3.5">
              <Skeleton className="w-8 h-8 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && error && (
        <ErrorState message={error.message} code={error.code} onRetry={reload} />
      )}

      {!isLoading && !error && applications.length === 0 && (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      )}

      {!isLoading && !error && applications.length > 0 && (
        <ul className="divide-y divide-dark-border">
          {applications.map((application) => {
            const { label, tone } = statusMeta(application.status);
            return (
              <li
                key={application.id}
                className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 hover:bg-slate-50 transition-colors"
              >
                <span
                  className="grid place-items-center w-8 h-8 rounded-full bg-green-100 text-green-700 ring-1 ring-green-600/30 text-xs font-semibold shrink-0"
                  aria-hidden="true"
                >
                  {application.applicantName?.[0]?.toUpperCase() ?? "?"}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {application.applicantName}
                  </p>
                  <p className="text-[13px] text-slate-500 truncate">
                    {application.courseName || t("noCourse")}
                    <span className="text-slate-500 mx-1.5" aria-hidden="true">·</span>
                    {formatDateTime(application.createdAt)}
                  </p>
                </div>

                <StatusBadge tone={tone} label={label} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
