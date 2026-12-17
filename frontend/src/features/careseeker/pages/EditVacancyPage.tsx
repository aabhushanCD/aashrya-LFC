import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { ArrowLeft } from "lucide-react";
import { ErrorState, LoadingState, PageHeader } from "@/shared/components/ui";
import { vacancyService } from "@/features/vacancies/services/vacancyService";
import { getErrorMessage } from "@/shared/utils/errors";
import VacancyForm from "@/features/careseeker/components/VacancyForm";
import type { VacancyPayload } from "@/features/vacancies/types/vacancy";

function EditVacancyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const vacancyQuery = useQuery({
    queryKey: ["vacancy", id],
    queryFn: () => vacancyService.get(id ?? ""),
    enabled: Boolean(id),
  });

  const handleSubmit = async (payload: VacancyPayload) => {
    setSubmitting(true);
    try {
      await vacancyService.update(id ?? "", payload);
      await queryClient.invalidateQueries({ queryKey: ["my-vacancies"] });
      await queryClient.invalidateQueries({ queryKey: ["vacancy", id] });
      toast.success("Vacancy updated.");
      navigate("/careseeker/vacancies");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the vacancy."));
    } finally {
      setSubmitting(false);
    }
  };

  if (vacancyQuery.isLoading) return <LoadingState label="Loading vacancy..." />;
  if (vacancyQuery.isError) {
    return <ErrorState message={getErrorMessage(vacancyQuery.error, "Vacancy could not be loaded.")} onRetry={vacancyQuery.refetch} />;
  }
  if (!vacancyQuery.data) {
    return <ErrorState message="Vacancy data is unavailable." onRetry={vacancyQuery.refetch} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Careseeker"
        title="Edit vacancy"
        description="Keep the role details current. Closing a vacancy stops new applications."
        actions={
          <Link to="/careseeker/vacancies" className="btn-secondary">
            <ArrowLeft size={16} /> Back to vacancies
          </Link>
        }
      />
      <VacancyForm
        key={vacancyQuery.data.id}
        initialData={vacancyQuery.data}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Save changes"
        showStatus
      />
    </div>
  );
}

export default EditVacancyPage;
