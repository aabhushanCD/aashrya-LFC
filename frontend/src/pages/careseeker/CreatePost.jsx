import  { useState } from "react";

import { Plus, X } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";
import { toast } from "react-toastify";

const PostVacancy = () => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    location: "",
    salary: "",
  });

  const [requirements, setRequirements] = useState([]);
  const [requirementInput, setRequirementInput] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const addRequirement = () => {
    if (requirementInput.trim() === "") return;

    setRequirements([...requirements, requirementInput]);
    setRequirementInput("");
  };

  const removeRequirement = (index) => {
    setRequirements(requirements.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      await axiosInstance.post("/vacancy/vacancies/", {
        ...formData,
        salary: Number(formData.salary),
        requirements: requirements,
      });

      toast.success("Post Added Successfully!");

      setFormData({
        title: "",
        description: "",
        location: "",
        salary: "",
      });

      setRequirements([]);
    } catch (error) {
      console.error(error);
      alert("Failed to post vacancy");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center items-start p-8">
      <div className="w-full max-w-3xl bg-white shadow-lg rounded-xl p-8">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Post a Caregiver Vacancy
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Job Title
            </label>
            <input
              type="text"
              name="title"
              placeholder="Elderly Caregiver Needed"
              value={formData.title}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Job Description
            </label>
            <textarea
              name="description"
              rows="4"
              placeholder="Describe the responsibilities of the caregiver..."
              value={formData.description}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <input
              type="text"
              name="location"
              placeholder="Kathmandu"
              value={formData.location}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          {/* Salary */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Salary (Monthly)
            </label>
            <input
              type="number"
              name="salary"
              placeholder="20000"
              value={formData.salary}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          {/* Requirements */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Requirements
            </label>

            <div className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="Add requirement (e.g. First Aid)"
                value={requirementInput}
                onChange={(e) => setRequirementInput(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
              />

              <button
                type="button"
                onClick={addRequirement}
                className="bg-blue-600 text-white px-4 rounded-lg flex items-center gap-1 hover:bg-blue-700"
              >
                <Plus size={16} /> Add
              </button>
            </div>

            {/* Requirement Tags */}
            <div className="flex flex-wrap gap-2">
              {requirements.map((req, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm"
                >
                  {req}

                  <button
                    type="button"
                    onClick={() => removeRequirement(index)}
                    className="text-blue-700 hover:text-red-500"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition"
          >
            {loading ? "Posting..." : "Post Vacancy"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PostVacancy;
