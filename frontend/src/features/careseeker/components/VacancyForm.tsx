import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { Field } from "@/shared/components/ui";
import type { Vacancy, VacancyPayload } from "@/features/vacancies/types/vacancy";

interface VacancyFormState {
  title: string;
  description: string;
  location: string;
  salary: string | number;
  work_type: string;
  status: string;
}

interface VacancyFormProps {
  initialData?: Partial<Vacancy> | null;
  onSubmit: (payload: VacancyPayload) => void | Promise<void>;
  submitting: boolean;
  submitLabel?: string;
  showStatus?: boolean;
}

const EMPTY_FORM: VacancyFormState = {
  title: "",
  description: "",
  location: "",
  salary: "",
  work_type: "full-time",
  status: "open",
};

const WORK_TYPES = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "live-in", label: "Live-in" },
  { value: "hourly", label: "Hourly" },
  { value: "contract", label: "Contract" },
];

function VacancyForm({
  initialData,
  onSubmit,
  submitting,
  submitLabel = "Publish vacancy",
  showStatus = false,
}: VacancyFormProps) {
  const [form, setForm] = useState<VacancyFormState>(() =>
    initialData
      ? {
          title: initialData.title || "",
          description: initialData.description || "",
          location: initialData.location || "",
          salary: initialData.salary ?? "",
          work_type: initialData.work_type || "full-time",
          status: initialData.status || "open",
        }
      : EMPTY_FORM,
  );
  const [requirements, setRequirements] = useState<string[]>(() =>
    Array.isArray(initialData?.requirements) ? initialData.requirements : [],
  );
  const [requirementInput, setRequirementInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const updateField = <K extends keyof VacancyFormState>(name: K, value: VacancyFormState[K]) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const addRequirement = () => {
    const value = requirementInput.trim();
    if (!value) return;
    if (requirements.some((item) => item.toLowerCase() === value.toLowerCase())) {
      setRequirementInput("");
      return;
    }
    setRequirements((previous) => [...previous, value]);
    setRequirementInput("");
  };

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = "Add a clear job title.";
    if (!form.description.trim()) next.description = "Describe the care responsibilities.";
    if (!form.location.trim()) next.location = "Add a location.";
    if (form.salary === "" || Number.isNaN(Number(form.salary)) || Number(form.salary) < 0) {
      next.salary = "Enter a valid non-negative salary.";
    }
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      salary: Number(form.salary),
      work_type: form.work_type,
      status: form.status,
      requirements,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="card p-5 sm:p-6">
        <h2 className="font-semibold text-slate-900">Role details</h2>
        <p className="mt-1 text-sm text-slate-500">Give caretakers the information they need to decide whether to apply.</p>

        <div className="mt-5 space-y-5">
          <Field label="Job title" htmlFor="title" error={errors.title} required>
            <input
              id="title"
              className={`input ${errors.title ? "border-rose-400" : ""}`}
              placeholder="e.g. Elderly caregiver for daily support"
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
            />
          </Field>

          <Field label="Description" htmlFor="description" error={errors.description} required hint="Include duties, schedule, and any special needs.">
            <textarea
              id="description"
              className={`textarea ${errors.description ? "border-rose-400" : ""}`}
              rows={5}
              placeholder="Describe the responsibilities and what a typical day looks like..."
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Location" htmlFor="location" error={errors.location} required>
              <input
                id="location"
                className={`input ${errors.location ? "border-rose-400" : ""}`}
                placeholder="e.g. Kathmandu"
                value={form.location}
                onChange={(e) => updateField("location", e.target.value)}
              />
            </Field>

            <Field label="Monthly salary (Rs.)" htmlFor="salary" error={errors.salary} required>
              <input
                id="salary"
                type="number"
                min="0"
                step="1"
                className={`input ${errors.salary ? "border-rose-400" : ""}`}
                placeholder="25000"
                value={form.salary}
                onChange={(e) => updateField("salary", e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Work type" htmlFor="work_type">
              <select
                id="work_type"
                className="select"
                value={form.work_type}
                onChange={(e) => updateField("work_type", e.target.value)}
              >
                {WORK_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </Field>

            {showStatus && (
              <Field label="Vacancy status" htmlFor="status">
                <select
                  id="status"
                  className="select"
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                >
                  <option value="open">Open — accepting applications</option>
                  <option value="closed">Closed — not accepting applications</option>
                </select>
              </Field>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <h2 className="font-semibold text-slate-900">Requirements</h2>
        <p className="mt-1 text-sm text-slate-500">Add short qualifications or qualities. These appear as tags on the job card.</p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            className="input flex-1"
            placeholder="e.g. First aid training"
            value={requirementInput}
            onChange={(e) => setRequirementInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addRequirement();
              }
            }}
          />
          <button type="button" className="btn-secondary shrink-0" onClick={addRequirement}>
            <Plus size={16} /> Add requirement
          </button>
        </div>

        {requirements.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {requirements.map((item, index) => (
              <span key={`${item}-${index}`} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700">
                {item}
                <button
                  type="button"
                  onClick={() => setRequirements((previous) => previous.filter((_, i) => i !== index))}
                  className="rounded p-0.5 text-violet-400 hover:bg-violet-100 hover:text-violet-700"
                  aria-label={`Remove ${item}`}
                >
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-400">No requirements added yet. You can publish without them.</p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={() => window.history.back()}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default VacancyForm;
