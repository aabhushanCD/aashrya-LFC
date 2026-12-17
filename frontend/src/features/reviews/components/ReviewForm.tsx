import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Send, Star } from "lucide-react";
import { Field } from "@/shared/components/ui";
import { reviewService } from "@/features/reviews/services/reviewService";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Review } from "@/features/reviews/types/review";

interface ReviewFormProps {
  revieweeId: number;
  jobId: number;
  existingReview?: Review | null;
  onSaved?: (review: Review) => void;
}

function ReviewForm({ revieweeId, jobId, existingReview = null, onSaved }: ReviewFormProps) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(existingReview?.rating ?? 0);
  const [comment, setComment] = useState(existingReview?.comment ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setRating(existingReview?.rating ?? 0);
    setComment(existingReview?.comment ?? "");
  }, [existingReview?.id, existingReview?.rating, existingReview?.comment]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error("Choose a rating from 1 to 5 stars.");
      return;
    }

    setSubmitting(true);
    try {
      const trimmed = comment.trim();
      const saved = existingReview
        ? await reviewService.update(existingReview.id, { rating, comment: trimmed })
        : await reviewService.create({
            reviewee: revieweeId,
            job: jobId,
            rating,
            comment: trimmed,
          });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-review"] }),
        queryClient.invalidateQueries({ queryKey: ["user-reviews"] }),
      ]);
      toast.success(
        existingReview
          ? "Review updated."
          : "Review submitted. It will appear once both sides review or after 2 days.",
      );
      onSaved?.(saved);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save your review."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Rating" htmlFor={`review-rating-${jobId}-${revieweeId}`} required>
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} star${star === 1 ? "" : "s"}`}
              onClick={() => setRating(star)}
              className="rounded-lg p-1.5 transition hover:bg-amber-50"
            >
              <Star
                size={26}
                className={star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-slate-600">
            {rating ? `${rating}/5` : "Not rated"}
          </span>
        </div>
      </Field>

      <Field
        label="Comment (optional)"
        htmlFor={`review-comment-${jobId}-${revieweeId}`}
        hint="Share what went well or what could be improved."
      >
        <textarea
          id={`review-comment-${jobId}-${revieweeId}`}
          rows={3}
          maxLength={2000}
          className="textarea"
          placeholder="Describe your experience working together..."
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </Field>

      <button type="submit" className="btn-primary" disabled={submitting}>
        <Send size={16} />
        {submitting ? "Saving..." : existingReview ? "Update review" : "Submit review"}
      </button>
    </form>
  );
}

export default ReviewForm;
