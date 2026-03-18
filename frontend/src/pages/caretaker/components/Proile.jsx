import { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Camera,
  ShieldCheck,
  FileText,
  Upload,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

const Profile = () => {
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    avatar: null,
    citizenship: null,
    certificate: null,
  });

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleFile = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.files[0] });

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
          <User className="w-6 h-6 text-blue-600" />
          Profile Settings
        </h2>
        <p className="text-gray-500 text-sm">
          Manage your personal information and verification documents.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center mb-8">
        <div
          className={`flex items-center gap-2 text-sm font-medium ${
            step === 1 ? "text-blue-600" : "text-gray-400"
          }`}
        >
          <User className="w-4 h-4" />
          Personal Info
        </div>

        <div className="flex-1 h-[2px] bg-gray-200 mx-4 relative">
          <div
            className={`absolute h-[2px] bg-blue-600 transition-all duration-300 ${
              step === 2 ? "w-full" : "w-0"
            }`}
          />
        </div>

        <div
          className={`flex items-center gap-2 text-sm font-medium ${
            step === 2 ? "text-blue-600" : "text-gray-400"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Verification
        </div>
      </div>

      <div className="bg-white border border-gray-200 shadow-sm rounded-2xl overflow-hidden">
        <div className="p-8">
          {/* STEP 1 - PERSONAL INFO */}
          {step === 1 && (
            <div className="space-y-6 animate-fadeIn">
              {/* Avatar */}
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center relative">
                  <Camera className="w-8 h-8 text-gray-400" />
                  <input
                    type="file"
                    name="avatar"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleFile}
                  />
                </div>
                <div>
                  <p className="text-sm text-gray-500">
                    Upload profile picture
                  </p>
                </div>
              </div>

              {/* Name */}
              <InputField
                icon={<User />}
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
              />

              {/* Email */}
              <InputField
                icon={<Mail />}
                name="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={handleChange}
              />

              {/* Phone */}
              <InputField
                icon={<Phone />}
                name="phone"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={handleChange}
              />

              {/* Location */}
              <InputField
                icon={<MapPin />}
                name="location"
                placeholder="Location"
                value={formData.location}
                onChange={handleChange}
              />

              <div className="flex justify-end">
                <button
                  onClick={() => setStep(2)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 - DOCUMENT VERIFICATION */}
          {step === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <UploadCard
                title="Citizenship Document"
                name="citizenship"
                onChange={handleFile}
              />

              <UploadCard
                title="Caretaking Certificate"
                name="certificate"
                onChange={handleFile}
              />

              <div className="flex justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="border border-gray-300 px-5 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition">
                  Save Profile
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* Reusable Input Component */
const InputField = ({ icon, ...props }) => (
  <div>
    <div className="relative">
      <div className="absolute left-3 top-3 text-gray-400 w-5 h-5">{icon}</div>
      <input
        {...props}
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
      />
    </div>
  </div>
);

/* Upload Card Component */
const UploadCard = ({ title, name, onChange }) => (
  <div>
    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
      <FileText className="w-4 h-4 text-gray-500" />
      {title}
    </label>

    <label className="mt-2 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-blue-500 transition rounded-xl h-36 cursor-pointer">
      <Upload className="text-gray-400" />
      <p className="text-sm text-gray-500 mt-2">Click to upload document</p>
      <input type="file" name={name} className="hidden" onChange={onChange} />
    </label>
  </div>
);

export default Profile;
