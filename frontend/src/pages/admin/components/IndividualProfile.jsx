import React, { useEffect, useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  BadgeCheck,
  Star,
  Briefcase,
  FileText,
  Clock,
} from "lucide-react";
import { useParams } from "react-router-dom";
import axiosInstance from "../../../utils/axiosInstance";

const AdminUserProfile = () => {
  const { id } = useParams();

  const [data, setData] = useState(null);
  const user = data?.data?.user;
  const profile = data?.data?.profile;
  console.log(data);
  useEffect(() => {
    const getUser = async () => {
      try {
        const res = await axiosInstance.get(`admin/users/profile/${id}`);
        setData(res.data);
      } catch (error) {
        console.error("Error fetching user profile:", error);
      }
    };

    getUser();
  }, [id]);

  if (!data) {
    return (
      <div className="flex justify-center items-center h-96 text-gray-500">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center gap-6">
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
          <User size={30} />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-800">{user?.name}</h2>
          <p className="text-gray-500">{user?.role}</p>

          <div className="flex gap-4 mt-2 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Mail size={16} /> {user?.email}
            </div>

            <div className="flex items-center gap-1">
              <Phone size={16} /> {user?.phone}
            </div>
          </div>
        </div>
      </div>

      {/* PROFILE DETAILS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* LEFT */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
          <h3 className="font-semibold text-gray-700 text-lg">
            Professional Information
          </h3>

          <div className="flex items-center gap-3 text-gray-700">
            <Briefcase size={18} className="text-blue-500" />
            Experience: {profile?.experience_years || 0} years
          </div>

          <div className="flex items-center gap-3 text-gray-700">
            <Clock size={18} className="text-blue-500" />
            Hourly Rate: Rs. {profile?.hourly_rate || "0"}
          </div>

          <div className="flex items-center gap-3 text-gray-700">
            <Star size={18} className="text-yellow-500" />
            Rating: {profile?.avg_rating || 0} ({profile?.rating_count || 0}{" "}
            reviews)
          </div>

          <div className="flex items-center gap-3 text-gray-700">
            <BadgeCheck size={18} className="text-green-500" />
            Verification:
            <span
              className={`ml-2 px-2 py-1 rounded text-xs ${
                profile?.verification_status === "verified"
                  ? "bg-green-100 text-green-700"
                  : profile?.verification_status === "pending"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-red-100 text-red-700"
              }`}
            >
              {profile?.verification_status || "pending"}
            </span>
          </div>

          <div className="flex items-center gap-3 text-gray-700">
            <MapPin size={18} className="text-red-500" />
            Location: {profile?.location?.name || "N/A"}
          </div>
        </div>

        {/* RIGHT */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
          <h3 className="font-semibold text-gray-700 text-lg">
            Certifications
          </h3>

          <div className="flex items-start gap-3 text-gray-700">
            <FileText size={18} className="text-blue-500 mt-1" />
            <p>{profile?.certifications || "No certifications provided"}</p>
          </div>

          <h3 className="font-semibold text-gray-700 text-lg mt-4">Bio</h3>

          <p className="text-gray-600 text-sm leading-relaxed">
            {profile?.bio || "No bio available"}
          </p>
        </div>
      </div>

      {/* DOCUMENT */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">
          Verification Document
        </h3>

        {profile?.document ? (
          <div className="flex items-center gap-4">
            <img
              src={profile.document}
              alt="Document"
              className="w-48 rounded-lg border"
            />

            <a
              href={profile.document}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              View Full Document
            </a>
          </div>
        ) : (
          <p className="text-gray-500">No document uploaded</p>
        )}
      </div>
    </div>
  );
};

export default AdminUserProfile;
