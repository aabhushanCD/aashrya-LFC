import { MapPin, Briefcase, DollarSign, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import axiosInstance from "../../utils/axiosInstance";
import { useVacancy } from "./caretaker.hooks";
import { toast } from "react-toastify";

const VacancyCard = () => {
  const { data, isLoading, error } = useVacancy();

  if (isLoading) {
    return <div>Loading</div>;
  }
  if (error) {
    return <div>{error}</div>;
  }

  const handelVaccancyApply = async (vacancyId) => {
    try {
      const res = await axiosInstance.post("/application/apply/", {
        vacancy: vacancyId,
      });
      if (res.status === 200) {
        toast.success("Successfully Apply");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };
  return (
    <div>
      {data.data?.map((vacancy) => (
        <Card
          key={vacancy.id}
          className="p-6 bg-white shadow-md border hover:shadow-lg transition-all rounded-xl"
        >
          {/* Header */}
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">
                {vacancy.title}
              </h2>
              <p className="text-sm text-gray-500">
                Posted {new Date(vacancy.created_at).toLocaleDateString()}
              </p>
            </div>

            <span className="px-3 py-1 text-xs rounded-full bg-green-100 text-green-700 capitalize">
              {vacancy.status}
            </span>
          </div>

          {/* Info Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm text-gray-600 mb-4">
            <div className="flex items-center gap-2">
              <MapPin size={16} />
              {vacancy.location}
            </div>

            <div className="flex items-center gap-2">
              <Briefcase size={16} />
              {vacancy.work_type}
            </div>

            <div className="flex items-center gap-2">Rs. {vacancy.salary}</div>

            <div className="flex items-center gap-2">
              <Clock size={16} />
              Active
            </div>
          </div>

          {/* Description */}
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {vacancy.description}
          </p>

          {/* Requirements */}
          <div className="flex flex-wrap gap-2 mb-5">
            {vacancy.requirements?.map((req, index) => (
              <span
                key={index}
                className="px-2 py-1 text-xs bg-violet-100 text-violet-700 rounded-md"
              >
                {req}
              </span>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              onClick={() => handelVaccancyApply(vacancy.id)}
              className="flex-1 bg-violet-600 hover:bg-violet-700 text-white"
            >
              Apply
            </Button>

            <Button variant="outline" className="flex-1">
              View Details
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default VacancyCard;
