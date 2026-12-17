import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { FileSignature, Pencil, Plus, Trash2 } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
} from "@/shared/components/ui";
import { adminService } from "@/features/admin/services/adminService";
import { formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { AgreementTemplateItem } from "@/features/admin/types/admin";

interface TemplateFormState {
  title: string;
  body: string;
  is_active: boolean;
}

const EMPTY_FORM: TemplateFormState = { title: "", body: "", is_active: false };

function AgreementTemplatesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<AgreementTemplateItem | null>(null);
  const [form, setForm] = useState<TemplateFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AgreementTemplateItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const templatesQuery = useQuery({
    queryKey: ["admin-templates"],
    queryFn: adminService.templates,
  });

  const openCreate = () => {
    setEditingTemplate(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (template: AgreementTemplateItem) => {
    setEditingTemplate(template);
    setForm({
      title: template.title,
      body: template.body,
      is_active: template.is_active,
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    if (!form.title.trim()) {
      setFormError("Template title is required.");
      return;
    }
    if (!form.body.trim()) {
      setFormError("Template body is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        is_active: form.is_active,
      };
      if (editingTemplate) {
        await adminService.updateTemplate(editingTemplate.template_id, payload);
        toast.success("Agreement template updated.");
      } else {
        await adminService.createTemplate(payload);
        toast.success("Agreement template created.");
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-templates"] });
      setFormOpen(false);
      setEditingTemplate(null);
    } catch (error) {
      const message = getErrorMessage(error, "Could not save the agreement template.");
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteTemplate(deleteTarget.template_id);
      await queryClient.invalidateQueries({ queryKey: ["admin-templates"] });
      toast.success("Agreement template deleted.");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete the agreement template."));
    } finally {
      setDeleting(false);
    }
  };

  if (templatesQuery.isLoading) return <LoadingState label="Loading agreement templates..." />;
  if (templatesQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(templatesQuery.error, "Agreement templates could not be loaded.")}
        onRetry={templatesQuery.refetch}
      />
    );
  }

  const templates = templatesQuery.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Agreement templates"
        description="Manage the agreement wording used when a careseeker accepts an application. Only the active template is applied to new agreements."
        actions={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus size={17} /> New template
          </button>
        }
      />

      {templates.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title="No agreement templates yet"
          description="New agreements fall back to the built-in default wording until you create an active template."
          action={
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus size={16} /> Create template
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {templates.map((template) => (
            <article key={template.template_id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{template.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Created {formatDate(template.created_at)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    template.is_active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {template.is_active ? "Active" : "Inactive"}
                </span>
              </div>

              <pre className="mt-4 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-600">
                {template.body}
              </pre>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  className="btn-secondary h-9 px-3"
                  onClick={() => openEdit(template)}
                >
                  <Pencil size={15} /> Edit
                </button>
                <button
                  type="button"
                  className="btn-ghost h-9 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => setDeleteTarget(template)}
                >
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editingTemplate ? "Edit agreement template" : "New agreement template"}
        description="Use placeholders like {careseeker_name}, {caretaker_name}, {vacancy_title}, {location}, {amount}, {start_date}, {end_date}, {work_schedule}, {tasks}, and {special_terms}."
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="template-form" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingTemplate ? "Save changes" : "Create template"}
            </button>
          </>
        }
      >
        <form id="template-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <Field label="Title" htmlFor="template-title" required>
            <input
              id="template-title"
              className="input"
              placeholder="Standard care service agreement"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </Field>

          <Field label="Body" htmlFor="template-body" required>
            <textarea
              id="template-body"
              rows={10}
              className="textarea font-mono text-xs leading-relaxed"
              placeholder="CARE SERVICE AGREEMENT..."
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
            />
          </Field>

          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 accent-blue-600"
              checked={form.is_active}
              onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
            />
            Use this as the active template for new agreements
          </label>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete this template?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be removed. Existing agreements keep their saved text.`
            : ""
        }
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep template
            </button>
            <button type="button" className="btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete template"}
            </button>
          </>
        }
      />
    </div>
  );
}

export default AgreementTemplatesPage;
