import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Search, Star, UserRound, Wallet } from "lucide-react";
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/shared/components/ui";
import StarRating from "@/features/reviews/components/StarRating";
import { searchService } from "@/features/search/services/searchService";
import type { CaretakerSearchParams } from "@/features/search/types/search";
import { formatCurrency } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

const DAYS = [
  { value: "any", label: "Any day" },
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
  { value: "sunday", label: "Sunday" },
];

interface FilterFormState {
  radius: string;
  min_rate: string;
  max_rate: string;
  min_rating: string;
  day: string;
  time: string;
}

const DEFAULT_FILTERS: FilterFormState = {
  radius: "20",
  min_rate: "",
  max_rate: "",
  min_rating: "",
  day: "any",
  time: "",
};

function FindCaretakersPage() {
  const [form, setForm] = useState<FilterFormState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<CaretakerSearchParams>({
    radius: DEFAULT_FILTERS.radius,
    day: DEFAULT_FILTERS.day,
  });

  const resultsQuery = useQuery({
    queryKey: ["caretaker-search", appliedFilters],
    queryFn: () => searchService.caretakers(appliedFilters),
  });

  const updateField = (field: keyof FilterFormState, value: string) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedFilters({
      radius: form.radius || "20",
      min_rate: form.min_rate,
      max_rate: form.max_rate,
      min_rating: form.min_rating,
      day: form.day || "any",
      time: form.time,
    });
  };

  const results = resultsQuery.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Careseeker"
        title="Find caretakers"
        description="Search nearby caretakers by availability, rating, and hourly rate."
      />

      <form onSubmit={handleSearch} className="card mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="search-radius" className="label">Radius (km)</label>
            <input
              id="search-radius"
              type="number"
              min="1"
              className="input"
              value={form.radius}
              onChange={(event) => updateField("radius", event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="search-min-rate" className="label">Max hourly rate (Rs.)</label>
            <input
              id="search-min-rate"
              type="number"
              min="0"
              className="input"
              placeholder="Any"
              value={form.max_rate}
              onChange={(event) => updateField("max_rate", event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="search-min-rating" className="label">Minimum rating</label>
            <select
              id="search-min-rating"
              className="select"
              value={form.min_rating}
              onChange={(event) => updateField("min_rating", event.target.value)}
            >
              <option value="">Any rating</option>
              <option value="3">3+ stars</option>
              <option value="4">4+ stars</option>
              <option value="4.5">4.5+ stars</option>
            </select>
          </div>
          <div>
            <label htmlFor="search-day" className="label">Available on</label>
            <select
              id="search-day"
              className="select"
              value={form.day}
              onChange={(event) => updateField("day", event.target.value)}
            >
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>{day.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="search-time" className="label">Around time</label>
            <input
              id="search-time"
              type="time"
              className="input"
              value={form.time}
              onChange={(event) => updateField("time", event.target.value)}
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary h-11 w-full">
              <Search size={16} /> Search caretakers
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Results use your saved location. You can update it in{" "}
          <Link to="/careseeker/profile" className="font-semibold text-blue-600 hover:text-blue-700">
            account settings
          </Link>.
        </p>
      </form>

      {resultsQuery.isLoading ? (
        <LoadingState label="Searching caretakers..." />
      ) : resultsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(resultsQuery.error, "Caretaker search could not be completed.")}
          onRetry={resultsQuery.refetch}
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No caretakers match these filters"
          description="Try widening the radius, clearing the rate filter, or choosing another day."
          action={
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setForm(DEFAULT_FILTERS);
                setAppliedFilters({ radius: DEFAULT_FILTERS.radius, day: DEFAULT_FILTERS.day });
              }}
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            <span className="font-semibold text-slate-800">{results.length}</span> caretaker
            {results.length === 1 ? "" : "s"} found near you
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {results.map((caretaker) => (
              <article key={caretaker.caretaker_id} className="card p-5">
                <div className="flex items-start gap-4">
                  <Avatar name={caretaker.name} size="lg" src={caretaker.avatar_url} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/users/${caretaker.caretaker_id}`}
                        className="text-lg font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {caretaker.name}
                      </Link>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <MapPin size={12} /> {caretaker.distance_km} km away
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <StarRating value={caretaker.rating} size={14} />
                        {Number(caretaker.rating || 0).toFixed(1)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet size={15} className="text-slate-400" />
                        {formatCurrency(caretaker.hourly_rate)}/hr
                      </span>
                    </div>

                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin size={13} /> {caretaker.address || "Location not specified"}
                    </p>

                    <div className="mt-4">
                      <Link to={`/users/${caretaker.caretaker_id}`} className="btn-secondary h-9 px-3 text-sm">
                        <Star size={15} /> View profile
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default FindCaretakersPage;
