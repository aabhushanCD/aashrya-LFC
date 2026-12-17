import { useQuery } from "@tanstack/react-query";
import { reviewService } from "@/features/reviews/services/reviewService";
import ReviewForm from "@/features/reviews/components/ReviewForm";
import { ErrorState, LoadingState } from "@/shared/components/ui";
import { getErrorMessage } from "@/shared/utils/errors";

interface AgreementReviewSectionProps {
  jobId: number;
  revieweeId: number;
  revieweeName: string;
}

function AgreementReviewSection({ jobId, revieweeId, revieweeName }: AgreementReviewSectionProps) {
  const mineQuery = useQuery({
    queryKey: ["my-review", String(jobId), String(revieweeId)],
    queryFn: () => reviewService.mine({ job: jobId, reviewee: revieweeId }),
  });

  const existingReview = mineQuery.data?.[0] ?? null;

  return (
    <section className="card p-6">
      <h2 className="font-semibold text-slate-900">
        {existingReview ? "Your review" : `Review ${revieweeName}`}
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Reviews can be submitted within 2 days of completion and become public once both sides
        review or after 2 days. You can edit your review within 24 hours.
      </p>

      <div className="mt-5">
        {mineQuery.isLoading ? (
          <LoadingState label="Loading your review..." />
        ) : mineQuery.isError ? (
          <ErrorState
            message={getErrorMessage(mineQuery.error, "Your review could not be loaded.")}
            onRetry={mineQuery.refetch}
          />
        ) : (
          <ReviewForm
            revieweeId={revieweeId}
            jobId={jobId}
            existingReview={existingReview}
          />
        )}
      </div>
    </section>
  );
}

export default AgreementReviewSection;
