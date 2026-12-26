"use client";

import { useTranslations } from "next-intl";
import { AdminShell } from "@/components/admin/AdminShell";
import { BranchesTable } from "@/components/admin/BranchesTable";

export default function AdminBranchesPage() {
  const t = useTranslations("admin.pages.branches");

  return (
    <AdminShell title={t("title")} description={t("description")}>
      <BranchesTable />
    </AdminShell>
  );
}
