import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { AlertTriangle } from "lucide-react";
import { Field, Modal } from "@/shared/components/ui";
import { disputeService } from "@/features/disputes/services/disputeService";
import { getErrorMessage } from "@/shared/utils/errors";
import { formatCurrency } from "@/shared/utils/format";
import type { AgreementListItem } from "@/features/agreements/types/agreement";
import type { Dispute, DisputeCategory, DisputeCreatePayload, DisputePriority } from "@/features/disputes/types/dispute";

interface NewDisputeModalProps {
  agreements: AgreementListItem[];
  preselectedAgreementId?: string;
  onClose: () => void;
  onCreated: (dispute: Dispute) => void;
}

interface NewDisputeForm {
  agreement_id: string;
  category: DisputeCategory;
  priority: DisputePriority;
  issue_description: string;
}

const CATEGORIES: Array<{ value: DisputeCategory; label: string }> = [
  { value: "payment", label: "Payment" },
  { value: "care_quality", label: "Care quality" },
  { value: "safety", label: "Safety" },
  { value: "schedule", label: "Schedule" },
  { value: "conduct", label: "Conduct" },
  { value: "other", label: "Other" },
];

function NewDisputeModal({
  agreements,
  preselectedAgreementId = "",
  onClose,
  onCreated,
}: NewDisputeModalProps) {
  const queryClient = useQueryClient();
  const initialAgreement =
    agreements.find((item) => item.agreement_id === preselectedAgreementId) || agreements[0];
  const [form, setForm] = useState<NewDisputeForm>({
    agreement_id: initialAgreement?.agreement_id || "",
    category: "other",
    priority: "medium",
    issue_description: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedAgreement = agreements.find((item) => item.agreement_id === form.agreement_id);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!form.agreement_id) {
      setError("Select an agreement.");
      return;
    }
    if (form.issue_description.trim().length < 10) {
      setError("Describe the issue in at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: DisputeCreatePayload = {
        ...form,
        issue_description: form.issue_description.trim(),
      };
      const dispute = await disputeService.create(payload);
      await queryClient.invalidateQueries({ queryKey: ["disputes"] });
      toast.success("Dispute submitted. An administrator will review it.");
      onCreated(dispute);
      onClose();
    } catch (requestError) {
      const message = getErrorMessage(requestError, "Could not submit the dispute.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title="Raise a dispute"
      description="Explain what went wrong with an agreement. Be clear and factual so it can be reviewed fairly."
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="new-dispute-form" className="btn-primary" disabled={submitting || !agreements.length}>
            <AlertTriangle size={16} /> {submitting ? "Submitting..." : "Submit dispute"}
          </button>
        </>
      }
    >
      {agreements.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          You don't have any agreements yet. A dispute can be raised after a careseeker accepts an application and an agreement exists.
        </div>
      ) : (
        <form id="new-dispute-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <Field label="Agreement" htmlFor="dispute-agreement" required>
            <select
              id="dispute-agreement"
              className="select"
              value={form.agreement_id}
              onChange={(event) => setForm({ ...form, agreement_id: event.target.value })}
            >
              {agreements.map((agreement) => (
                <option key={agreement.agreement_id} value={agreement.agreement_id}>
                  {agreement.vacancy_title} — {agreement.caretaker_name} / {agreement.careseeker_name} ({agreement.agreement_status})
                </option>
              ))}
            </select>
          </Field>

          {selectedAgreement && (
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Caretaker</p>
                <p className="mt-1 font-semibold text-slate-800">{selectedAgreement.caretaker_name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Careseeker</p>
                <p className="mt-1 font-semibold text-slate-800">{selectedAgreement.careseeker_name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Agreed price</p>
                <p className="mt-1 font-semibold text-slate-800">{formatCurrency(selectedAgreement.agreed_price)}</p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="dispute-category" required>
              <select
                id="dispute-category"
                className="select"
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value as DisputeCategory })}
              >
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Priority" htmlFor="dispute-priority" required>
              <select
                id="dispute-priority"
                className="select"
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value as DisputePriority })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>
          </div>

          <Field
            label="What happened?"
            htmlFor="dispute-description"
            required
            hint="Include dates, agreed terms, and what outcome you are seeking."
          >
            <textarea
              id="dispute-description"
              rows={5}
              className="textarea"
              placeholder="Describe the issue in detail..."
              value={form.issue_description}
              onChange={(event) => setForm({ ...form, issue_description: event.target.value })}
            />
          </Field>
        </form>
      )}
    </Modal>
  );
}

export default NewDisputeModal;
