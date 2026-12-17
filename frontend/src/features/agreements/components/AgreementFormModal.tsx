import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { FileSignature } from "lucide-react";
import { Field, Modal } from "@/shared/components/ui";
import { applicationService } from "@/features/applications/services/applicationService";
import { getErrorMessage } from "@/shared/utils/errors";
import { formatCurrency } from "@/shared/utils/format";
import type { Application } from "@/features/applications/types/application";

interface AgreementFormModalProps {
  application: Application;
  onClose: () => void;
  onCreated: (agreementId: string) => void;
}

interface AgreementFormState {
  agreed_price: string;
  start_date: string;
  end_date: string;
  work_schedule: string;
  tasks: string;
  special_terms: string;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function AgreementFormModal({ application, onClose, onCreated }: AgreementFormModalProps) {
  const queryClient = useQueryClient();
  const today = new Date();
  const defaultEnd = new Date(today);
  defaultEnd.setDate(defaultEnd.getDate() + 30);

  const [form, setForm] = useState<AgreementFormState>({
    agreed_price: String(application.vacancy_salary ?? ""),
    start_date: isoDate(today),
    end_date: isoDate(defaultEnd),
    work_schedule: "",
    tasks: "",
    special_terms: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = <K extends keyof AgreementFormState>(name: K, value: AgreementFormState[K]) =>
    setForm((previous) => ({ ...previous, [name]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const price = Number(form.agreed_price);
    if (form.agreed_price === "" || Number.isNaN(price) || price < 0) {
      setError("Enter a valid agreed price.");
      return;
    }
    if (!form.start_date || !form.end_date) {
      setError("Start date and end date are required.");
      return;
    }
    if (form.end_date < form.start_date) {
      setError("End date must be on or after the start date.");
      return;
    }
    if (!form.work_schedule.trim()) {
      setError("Add the work schedule or hours.");
      return;
    }
    if (!form.tasks.trim()) {
      setError("Describe the caretaker's main tasks.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await applicationService.accept(application.id, {
        agreed_price: price,
        start_date: form.start_date,
        end_date: form.end_date,
        work_schedule: form.work_schedule.trim(),
        tasks: form.tasks.trim(),
        special_terms: form.special_terms.trim(),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["careseeker-applications"] }),
        queryClient.invalidateQueries({ queryKey: ["my-vacancies"] }),
        queryClient.invalidateQueries({ queryKey: ["agreements"] }),
      ]);
      toast.success("Application accepted. Agreement created and sent to the caretaker.");
      onCreated(result.agreement_id);
      onClose();
    } catch (requestError) {
      const message = getErrorMessage(requestError, "Could not create the agreement.");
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
      title="Create agreement"
      description={`Set the terms between you and ${application.caretaker_name} for "${application.vacancy_title}".`}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="agreement-form" className="btn-primary" disabled={submitting}>
            <FileSignature size={16} /> {submitting ? "Generating..." : "Accept & generate agreement"}
          </button>
        </>
      }
    >
      <form id="agreement-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          <p><span className="font-semibold text-slate-800">Caretaker:</span> {application.caretaker_name}</p>
          <p className="mt-1"><span className="font-semibold text-slate-800">Vacancy:</span> {application.vacancy_title}</p>
          <p className="mt-1"><span className="font-semibold text-slate-800">Listed salary:</span> {formatCurrency(application.vacancy_salary)}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Agreed monthly price (Rs.)" htmlFor="agreement-price" required>
            <input
              id="agreement-price"
              type="number"
              min="0"
              className="input"
              value={form.agreed_price}
              onChange={(event) => update("agreed_price", event.target.value)}
            />
          </Field>
          <Field label="Start date" htmlFor="agreement-start" required>
            <input
              id="agreement-start"
              type="date"
              className="input"
              value={form.start_date}
              onChange={(event) => update("start_date", event.target.value)}
            />
          </Field>
          <Field label="End date" htmlFor="agreement-end" required>
            <input
              id="agreement-end"
              type="date"
              className="input"
              value={form.end_date}
              onChange={(event) => update("end_date", event.target.value)}
            />
          </Field>
        </div>

        <Field label="Work schedule" htmlFor="agreement-schedule" required hint="Days and hours the caretaker will work.">
          <input
            id="agreement-schedule"
            className="input"
            placeholder="e.g. Monday to Friday, 9:00 AM - 3:00 PM"
            value={form.work_schedule}
            onChange={(event) => update("work_schedule", event.target.value)}
          />
        </Field>

        <Field label="Tasks and responsibilities" htmlFor="agreement-tasks" required>
          <textarea
            id="agreement-tasks"
            rows={3}
            className="textarea"
            placeholder="Describe the main duties, care routines, and expectations."
            value={form.tasks}
            onChange={(event) => update("tasks", event.target.value)}
          />
        </Field>

        <Field label="Special terms (optional)" htmlFor="agreement-terms">
          <textarea
            id="agreement-terms"
            rows={2}
            className="textarea"
            placeholder="Holidays, transport, notice period, or anything else agreed."
            value={form.special_terms}
            onChange={(event) => update("special_terms", event.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}

export default AgreementFormModal;
