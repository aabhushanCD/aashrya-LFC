 // custom hook to fetch MyApplications
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, XCircle } from "lucide-react";
import { useVacancyApplications } from "../caretaker.hooks";

const MyApplications = () => {
  const { data, isLoading, error } = useVacancyApplications();

  if (isLoading) return <div className="text-center py-10">Loading...</div>;
  if (error)
    return <div className="text-center py-10 text-red-500">{error}</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">My Applications</h1>

      {data.data?.length === 0 && (
        <p className="text-gray-500 text-center py-10">
          You haven't applied to any vacancies yet.
        </p>
      )}

      {data.data?.map((app) => (
        <Card
          key={app.id}
          className="p-6 rounded-xl shadow-md border hover:shadow-lg transition-all bg-white"
        >
          {/* Header: Vacancy Title & Date */}
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-800">
              {app.vacancy_title}
            </h2>
            <span className="text-sm text-gray-500">
              Applied: {new Date(app.applied_at).toLocaleDateString()}
            </span>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2 mb-3">
            {app.status === "pending" && (
              <Badge className="bg-yellow-100 text-yellow-800 flex items-center gap-1">
                <Clock size={16} /> Pending
              </Badge>
            )}
            {app.status === "accepted" && (
              <Badge className="bg-green-100 text-green-800 flex items-center gap-1">
                <CheckCircle size={16} /> Accepted
              </Badge>
            )}
            {app.status === "rejected" && (
              <Badge className="bg-red-100 text-red-800 flex items-center gap-1">
                <XCircle size={16} /> Rejected
              </Badge>
            )}
          </div>

          {/* Message */}
          <div className="mb-3">
            <p className="text-gray-600 text-sm">
              <span className="font-medium">Message:</span>{" "}
              {app.message || "No message sent."}
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition">
              View Vacancy
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default MyApplications;
