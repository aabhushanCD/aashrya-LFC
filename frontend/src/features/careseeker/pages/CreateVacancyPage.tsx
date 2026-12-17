import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { getErrorMessage } from "@/shared/utils/errors";
import VacancyForm from "@/features/careseeker/components/VacancyForm";
import type { VacancyPayload } from "@/features/vacancies/types/vacancy";

function CreateVacancyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (payload: VacancyPayload) => {
    setSubmitting(true);
    setError("");
    try {
      await vacancyService.create(payload);
      await queryClient.invalidateQueries({ queryKey: ["my-vacancies"] });
      toast.success("Vacancy published. Caretakers can now apply.");
      navigate("/careseeker/vacancies");
    } catch (requestError) {
      const message = getErrorMessage(requestError, "Could not publish the vacancy.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Careseeker"
        title="Post a care vacancy"
        description="Describe the role clearly so the right caretakers can apply with confidence."
        actions={
          <Link to="/careseeker/vacancies" className="btn-secondary">
            <ArrowLeft size={16} /> My vacancies
          </Link>
        }
      />
      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}
      <VacancyForm onSubmit={handleSubmit} submitting={submitting} submitLabel="Publish vacancy" />
    </div>
  );
}

export default CreateVacancyPage;
