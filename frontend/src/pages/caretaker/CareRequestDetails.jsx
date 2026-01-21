import React from "react";
import {
  MapPin,
  Calendar,
  Wallet,
  User,
  ClipboardList,
  ArrowLeft,
  CheckCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const CareRequestDetails = () => {
  const navigate = useNavigate();

  // Temporary mock data (replace with API data)
  const careRequest = {
    title: "Anisha is seeking a Caretaker",
    description:
      "Looking for an experienced and compassionate caretaker to assist with daily activities and basic medical care.",
    location: "Kathmandu",
    salary: 15000,
    startDate: "2026-02-01",
    endDate: "2026-04-01",
    careSeeker: "Anisha Sharma",
    requirements: [
      "2+ years experience",
      "Elderly care knowledge",
      "First-aid skills",
    ],
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-md p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-gray-800">
                {careRequest.title}
              </h1>
              <p className="text-gray-500 flex items-center gap-2 mt-2">
                <User className="w-4 h-4" />
                {careRequest.careSeeker}
              </p>
            </div>

            <span className="px-4 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
              Open
            </span>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-700 mb-2 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-blue-600" />
              Description
            </h3>
            <p className="text-gray-600 leading-relaxed">
              {careRequest.description}
            </p>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg">
              <MapPin className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Location</p>
                <p className="font-medium text-gray-800">
                  {careRequest.location}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg">
              <Wallet className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Salary</p>
                <p className="font-medium text-gray-800">
                  NPR {careRequest.salary}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg">
              <Calendar className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Start Date</p>
                <p className="font-medium text-gray-800">
                  {careRequest.startDate}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg">
              <Calendar className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">End Date</p>
                <p className="font-medium text-gray-800">
                  {careRequest.endDate}
                </p>
              </div>
            </div>
          </div>

          {/* Requirements */}
          <div className="mb-8">
            <h3 className="text-lg font-medium text-gray-700 mb-3">
              Requirements
            </h3>
            <ul className="space-y-2">
              {careRequest.requirements.map((req, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 text-gray-600"
                >
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  {req}
                </li>
              ))}
            </ul>
          </div>

          {/* Action Button */}
          <div className="flex justify-end">
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition">
              Apply for Care
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareRequestDetails;
