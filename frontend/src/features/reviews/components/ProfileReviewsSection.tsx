import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Avatar, ErrorState, LoadingState } from "@/shared/components/ui";
import StarRating from "@/features/reviews/components/StarRating";
import { reviewService } from "@/features/reviews/services/reviewService";
import { formatDate } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

interface ProfileReviewsSectionProps {
  userId: number;
}

function ProfileReviewsSection({ userId }: ProfileReviewsSectionProps) {
  const reviewsQuery = useQuery({
    queryKey: ["user-reviews", String(userId)],
    queryFn: () => reviewService.listForUser(userId),
  });

  if (reviewsQuery.isLoading) {
    return (
      <section className="card p-6">
        <h2 className="font-semibold text-slate-900">Reviews</h2>
        <div className="mt-4">
          <LoadingState label="Loading reviews..." />
        </div>
      </section>
    );
  }

  if (reviewsQuery.isError) {
    return (
      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Reviews</h2>
        <div className="mt-4">
          <ErrorState
            message={getErrorMessage(reviewsQuery.error, "Reviews could not be loaded.")}
            onRetry={reviewsQuery.refetch}
          />
        </div>
      </section>
    );
  }

  const reviews = reviewsQuery.data || [];
  const average = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Reviews</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Feedback from completed agreements.
          </p>
        </div>
        {reviews.length > 0 && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
            <StarRating value={average} size={15} />
            {average.toFixed(1)}
            <span className="font-normal text-amber-700">
              ({reviews.length} review{reviews.length === 1 ? "" : "s"})
            </span>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
          <Star className="mx-auto text-slate-300" size={26} />
          <p className="mt-2 text-sm font-medium text-slate-700">No reviews yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Reviews appear after a completed agreement.
          </p>
        </div>
      ) : (
        <div className="mt-5 divide-y divide-slate-100">
          {reviews.map((review) => (
            <article key={review.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-start gap-3">
                <Link to={`/users/${review.reviewer}`} aria-label={`View ${review.reviewer_name}'s profile`}>
                  <Avatar name={review.reviewer_name} size="sm" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/users/${review.reviewer}`}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {review.reviewer_name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {review.job_title} · {formatDate(review.created_at)}
                      </p>
                    </div>
                    <StarRating value={review.rating} size={14} />
                  </div>
                  {review.comment && (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {review.comment}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default ProfileReviewsSection;
