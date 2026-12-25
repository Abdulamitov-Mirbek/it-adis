"use client";

import { useCallback, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { adminAPI, ApiRequestError } from "@/lib/admin-api";
import type { Course } from "@/lib/types/admin";
import { Badge, Button, Card, CardHeader, StatusBadge } from "./ui/primitives";
import { EmptyState, ErrorState, TableSkeleton } from "./ui/states";
import { Pagination, TableWrap, Td, Th, Tr } from "./ui/DataTable";
import { useDateFormat, useLevelMeta } from "./status";
import { useAdminQuery } from "./useAdminQuery";
import { CourseFormDialog } from "./CourseFormDialog";

const PAGE_SIZE = 10;

export function CoursesTable() {
  const t = useTranslations("admin.courses");
  const levelMeta = useLevelMeta();
  const { formatDate } = useDateFormat();
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Course | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Bumped on every open so the dialog remounts with fresh state each time,
  // including two "New course" opens in a row.
  const [formInstance, setFormInstance] = useState(0);

  const { data, error, isLoading, reload } = useAdminQuery(
    useCallback(() => adminAPI.getCourses(page, PAGE_SIZE), [page])
  );

  const openCreate = useCallback(() => {
    setEditing(undefined);
    setFormInstance((value) => value + 1);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((course: Course) => {
    setEditing(course);
    setFormInstance((value) => value + 1);
    setDialogOpen(true);
  }, []);

  const handleDelete = useCallback(
    async (course: Course) => {
      // The backend soft-deletes, so this is reversible by editing the course
      // and switching it back to active. The confirmation says so, because
      // "Delete" on its own reads as permanent and stops people using it.
      const confirmed = window.confirm(t("archiveConfirm", { title: course.title }));
      if (!confirmed) return;

      setPendingDelete(course.slug);
      setActionError(null);
      try {
        await adminAPI.deleteCourse(course.slug);
        reload();
      } catch (caught) {
        setActionError(
          caught instanceof ApiRequestError ? caught.message : t("archiveFailed")
        );
      } finally {
        setPendingDelete(null);
      }
    },
    [reload, t]
  );

  const courses = data?.courses ?? [];

  return (
    <>
      <Card>
        <CardHeader
          title={t("title")}
          description={t("description")}
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus size={15} aria-hidden="true" />
              {t("new")}
            </Button>
          }
        />

        {actionError && (
          <p
            className="mx-4 sm:mx-5 mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[13px] text-red-700"
            role="alert"
          >
            {actionError}
          </p>
        )}

        {isLoading && <TableSkeleton rows={5} columns={5} />}

        {!isLoading && error && (
          <ErrorState message={error.message} code={error.code} onRetry={reload} />
        )}

        {!isLoading && !error && courses.length === 0 && (
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus size={15} aria-hidden="true" />
                {t("new")}
              </Button>
            }
          />
        )}

        {!isLoading && !error && courses.length > 0 && (
          <>
            {/* Phones: a card per course with the actions as full-size
                buttons, instead of a six-column table scrolled sideways. */}
            <ul className="md:hidden divide-y divide-dark-border">
              {courses.map((course) => {
                const level = levelMeta(course.level);
                return (
                  <li key={course.id} className="px-4 py-4 space-y-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 break-words">{course.title}</p>
                      <p className="text-[13px] text-slate-500 mt-0.5 line-clamp-2">
                        {course.description}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono mt-1 break-all">
                        /{course.slug}
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        {t("added", { date: formatDate(course.createdAt) })}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        tone={course.isActive ? "green" : "neutral"}
                        label={course.isActive ? t("active") : t("archived")}
                      />
                      <Badge tone={level.tone}>{level.label}</Badge>
                      {course.isFeatured && <Badge tone="amber">{t("featured")}</Badge>}
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-[13px]">
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {t("columns.duration")}
                        </dt>
                        <dd className="text-slate-700 mt-0.5 break-words">{course.duration}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {t("columns.applications")}
                        </dt>
                        <dd className="text-slate-900 mt-0.5 tabular-nums">
                          {course._count?.applications ?? 0}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex gap-2">
                      <Button
                        className="flex-1"
                        onClick={() => openEdit(course)}
                        aria-label={t("editAria", { title: course.title })}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        {t("edit")}
                      </Button>
                      {course.isActive && (
                        <Button
                          variant="danger"
                          className="w-11 px-0"
                          loading={pendingDelete === course.slug}
                          onClick={() => handleDelete(course)}
                          aria-label={t("archiveAria", { title: course.title })}
                        >
                          {pendingDelete !== course.slug && (
                            <Trash2 size={16} aria-hidden="true" />
                          )}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <TableWrap className="hidden md:block">
              <thead>
                <tr>
                  <Th>{t("columns.course")}</Th>
                  <Th>{t("columns.level")}</Th>
                  <Th>{t("columns.duration")}</Th>
                  <Th align="right">{t("columns.applications")}</Th>
                  <Th>{t("columns.status")}</Th>
                  <Th align="right">
                    <span className="sr-only">{t("columns.actions")}</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  const level = levelMeta(course.level);
                  return (
                    <Tr key={course.id}>
                      <Td>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-slate-900 truncate">
                              {course.title}
                            </p>
                            {course.isFeatured && <Badge tone="amber">{t("featured")}</Badge>}
                          </div>
                          <p className="text-[13px] text-slate-500 truncate max-w-sm">
                            {course.description}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                            /{course.slug}
                            <span className="text-slate-500 mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            {t("added", { date: formatDate(course.createdAt) })}
                          </p>
                        </div>
                      </Td>

                      <Td>
                        <Badge tone={level.tone}>{level.label}</Badge>
                      </Td>

                      <Td className="text-slate-600 whitespace-nowrap">{course.duration}</Td>

                      <Td align="right" className="tabular-nums text-slate-900">
                        {course._count?.applications ?? 0}
                      </Td>

                      <Td>
                        <StatusBadge
                          tone={course.isActive ? "green" : "neutral"}
                          label={course.isActive ? t("active") : t("archived")}
                        />
                      </Td>

                      <Td align="right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(course)}
                            aria-label={t("editAria", { title: course.title })}
                          >
                            <Pencil size={14} aria-hidden="true" />
                            {t("edit")}
                          </Button>
                          {course.isActive && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-slate-500 hover:text-red-700 hover:bg-red-50"
                              loading={pendingDelete === course.slug}
                              onClick={() => handleDelete(course)}
                              aria-label={t("archiveAria", { title: course.title })}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </TableWrap>

            {data?.pagination && (
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            )}
          </>
        )}
      </Card>

      <CourseFormDialog
        key={formInstance}
        open={dialogOpen}
        course={editing}
        onOpenChange={setDialogOpen}
        onSaved={reload}
      />
    </>
  );
}
