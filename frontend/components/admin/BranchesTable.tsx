"use client";

import { useCallback, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { adminAPI, ApiRequestError } from "@/lib/admin-api";
import type { Branch } from "@/lib/branches";
import { Badge, Button, Card, CardHeader, StatusBadge } from "./ui/primitives";
import { EmptyState, ErrorState, TableSkeleton } from "./ui/states";
import { TableWrap, Td, Th, Tr } from "./ui/DataTable";
import { useAdminQuery } from "./useAdminQuery";
import { BranchFormDialog } from "./BranchFormDialog";

const branchLabel = (branch: Branch) => `${branch.city}, ${branch.address}`;

/** The school's branches. Unpaginated, like the mentors: there are a handful. */
export function BranchesTable() {
  const t = useTranslations("admin.branches");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Bumped on every open so the dialog remounts with fresh state each time.
  const [formInstance, setFormInstance] = useState(0);

  const { data, error, isLoading, reload } = useAdminQuery(
    useCallback(() => adminAPI.getBranches(), [])
  );

  const openForm = (branch?: Branch) => {
    setEditing(branch);
    setFormInstance((value) => value + 1);
    setDialogOpen(true);
  };

  const handleDelete = async (branch: Branch) => {
    if (!window.confirm(t("deleteConfirm", { name: branchLabel(branch) }))) return;

    setPendingDelete(branch.id);
    setActionError(null);
    try {
      await adminAPI.deleteBranch(branch.id);
      reload();
    } catch (caught) {
      setActionError(caught instanceof ApiRequestError ? caught.message : t("deleteFailed"));
    } finally {
      setPendingDelete(null);
    }
  };

  const branches = data ?? [];
  // A new branch goes to the end of the list unless the operator says otherwise.
  const nextOrder = branches.reduce((max, branch) => Math.max(max, branch.order), 0) + 1;

  const newButton = (
    <Button variant="primary" size="sm" onClick={() => openForm()}>
      <Plus size={15} aria-hidden="true" />
      {t("new")}
    </Button>
  );

  const badges = (branch: Branch) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <StatusBadge
        tone={branch.isActive ? "green" : "neutral"}
        label={branch.isActive ? t("visible") : t("hidden")}
      />
      {branch.lat === null && <Badge tone="neutral">{t("noMap")}</Badge>}
    </div>
  );

  const summary = (branch: Branch) => (
    <>
      <p className="font-medium text-slate-900 break-words">
        {branch.city}
        {branch.name && <span className="font-normal text-slate-500"> · {branch.name}</span>}
      </p>
      <p className="text-[13px] text-slate-500 break-words">{branch.address}</p>
    </>
  );

  return (
    <>
      <Card>
        <CardHeader title={t("title")} description={t("description")} action={newButton} />

        {actionError && (
          <p
            className="mx-4 sm:mx-5 mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[13px] text-red-700"
            role="alert"
          >
            {actionError}
          </p>
        )}

        {isLoading && <TableSkeleton rows={3} columns={4} />}

        {!isLoading && error && (
          <ErrorState message={error.message} code={error.code} onRetry={reload} />
        )}

        {!isLoading && !error && branches.length === 0 && (
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={newButton}
          />
        )}

        {!isLoading && !error && branches.length > 0 && (
          <>
            {/* Phones: a card per branch; the table below takes over from md. */}
            <ul className="md:hidden divide-y divide-dark-border">
              {branches.map((branch) => (
                <li key={branch.id} className="px-4 py-4 space-y-3">
                  <div>
                    {summary(branch)}
                    {branch.phone && (
                      <p className="text-[13px] text-slate-500 tabular-nums">{branch.phone}</p>
                    )}
                  </div>
                  {badges(branch)}
                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => openForm(branch)}
                      aria-label={t("editAria", { name: branchLabel(branch) })}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      {t("edit")}
                    </Button>
                    <Button
                      variant="danger"
                      className="w-11 px-0"
                      loading={pendingDelete === branch.id}
                      onClick={() => void handleDelete(branch)}
                      aria-label={t("deleteAria", { name: branchLabel(branch) })}
                    >
                      {pendingDelete !== branch.id && <Trash2 size={16} aria-hidden="true" />}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            <TableWrap className="hidden md:block">
              <thead>
                <tr>
                  <Th>{t("columns.branch")}</Th>
                  <Th>{t("columns.phone")}</Th>
                  <Th align="right">{t("columns.order")}</Th>
                  <Th>{t("columns.status")}</Th>
                  <Th align="right">
                    <span className="sr-only">{t("columns.actions")}</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {branches.map((branch) => (
                  <Tr key={branch.id}>
                    <Td>{summary(branch)}</Td>
                    <Td className="tabular-nums text-slate-600">{branch.phone ?? "—"}</Td>
                    <Td align="right" className="tabular-nums text-slate-600">
                      {branch.order}
                    </Td>
                    <Td>{badges(branch)}</Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openForm(branch)}
                          aria-label={t("editAria", { name: branchLabel(branch) })}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          {t("edit")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-slate-500 hover:text-red-700 hover:bg-red-50"
                          loading={pendingDelete === branch.id}
                          onClick={() => void handleDelete(branch)}
                          aria-label={t("deleteAria", { name: branchLabel(branch) })}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          </>
        )}
      </Card>

      <BranchFormDialog
        key={formInstance}
        open={dialogOpen}
        branch={editing}
        defaultOrder={nextOrder}
        onOpenChange={setDialogOpen}
        onSaved={reload}
      />
    </>
  );
}
