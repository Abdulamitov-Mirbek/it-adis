"use client";

import { useCallback } from "react";
import {
  BookOpen,
  ClipboardList,
  Clock,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { adminAPI } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { Card } from "./ui/primitives";
import { ErrorState, Skeleton } from "./ui/states";
import { useAdminQuery } from "./useAdminQuery";

/** Four figures across the top: the shape of the business at a glance. */

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  accent: string;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-slate-500 leading-snug">{label}</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <span
          className={cn("hidden min-[400px]:grid place-items-center w-9 h-9 rounded-lg shrink-0", accent)}
          aria-hidden="true"
        >
          <Icon size={17} />
        </span>
      </div>
    </Card>
  );
}

function StatSkeleton() {
  return (
    <Card className="p-4 sm:p-5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-16 mt-3" />
      <Skeleton className="h-3 w-20 mt-2" />
    </Card>
  );
}

export function DashboardStats() {
  const t = useTranslations("admin.stats");
  const { data, error, isLoading, reload } = useAdminQuery(
    useCallback(() => adminAPI.getDashboardStats(), [])
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <ErrorState message={error.message} code={error.code} onRetry={reload} />
      </Card>
    );
  }

  if (!data) return null;

  const pending = data.applicationsByStatus?.pending ?? 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard
        label={t("totalApplications")}
        value={data.totalApplications}
        icon={ClipboardList}
        accent="bg-blue-50 text-blue-700 ring-1 ring-blue-500/20"
      />
      <StatCard
        label={t("awaitingReview")}
        value={pending}
        hint={pending > 0 ? t("needsAttention") : t("allCaughtUp")}
        icon={Clock}
        accent={pending > 0 ? "bg-amber-50 text-amber-700 ring-1 ring-amber-500/20" : "bg-slate-50 text-slate-500 ring-1 ring-slate-200"}
      />
      <StatCard
        label={t("activeCourses")}
        value={data.totalCourses}
        icon={BookOpen}
        accent="bg-green-50 text-green-700 ring-1 ring-green-600/30"
      />
      <StatCard
        label={t("acceptanceRate")}
        value={data.acceptanceRate}
        hint={t("accepted", { count: data.applicationsByStatus?.accepted ?? 0 })}
        icon={TrendingUp}
        accent="bg-violet-50 text-violet-700 ring-1 ring-violet-200"
      />
    </div>
  );
}
