import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  HeartPulse,
  HeartHandshake,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Mail,
  User,
  Upload,
  Loader,
} from "lucide-react";
import {
  validatePhone,
  validatePassword,
  validateAvatar,
} from "../../utils/helper";
import { useNavigate } from "react-router";
import { authService } from "../../services/authService";

const SignUp = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    role: "",
    name: "",
    phone: "",
    password: "",
    email: "",
    // avatar: null,
  });
  const [formState, setFormState] = useState({
    loading: false,
    errors: {},
    showPassword: false,
    avatarPreview: null,
    success: false,
  });
  // Handle Input Changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (formState.errors[name]) {
      setFormState((prev) => ({
        ...prev,
        errors: { ...prev.errors, [name]: "" },
      }));
    }
  };
  const handleRoleChange = (role) => {
    setFormData((prev) => ({ ...prev, role }));
    if (formState.errors.role) {
      setFormState((prev) => ({
        ...prev,
        errors: { ...prev.errors, role: "" },
      }));
    }
  };
  // const handleAvatarChange = (e) => {
  //   const file = e.target.files[0];
  //   if (file) {
  //     const error = validateAvatar(file);
  //     if (error) {
  //       setFormData((prev) => ({
  //         ...prev,
  //         errors: { ...prev.errors, avatar: error },
  //       }));
  //       return;
  //     }
  //     setFormData((prev) => ({ ...prev, avatar: file }));
  //     // Create Preview
  //     const reader = new FileReader();
  //     reader.onload = (e) => {
  //       setFormState((prev) => ({
  //         ...prev,
  //         avatarPreview: e.target.result,
  //         errors: { ...prev.errors, avatar: "" },
  //       }));
  //     };
  //     reader.readAsDataURL(file);
  //   }
  // };
  const validateForm = () => {
    const errors = {
      name: !formData.name ? "Enter full name" : "",
      phone: validatePhone(formData.phone),
      password: validatePassword(formData.password),
      role: !formData.role ? "Please select a role" : "",
      // avatar: "",
    };
    // Remove Empty Errors
    Object.keys(errors).forEach((key) => {
      if (!errors[key]) delete errors[key];
    });
    setFormState((prev) => ({ ...prev, errors }));
    return Object.keys(errors).length === 0;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log(formData);
    if (!validateForm()) return;
    setFormState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await authService.register(formData);
      console.log(res.message);
    } catch (error) {
      console.log("error", error);
      setFormState((prev) => ({
        ...prev,
        loading: false,
        errors: {
          submit:
            error.response?.data?.message ||
            "Registration failed. Please try again.",
        },
      }));
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8 overflow-y-auto">
      <motion.div
        className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Create Account
          </h2>
          <p className="text-gray-600">Sign up to create an Aashram account</p>
        </div>
        <form className="space-y-6" onSubmit={handleSubmit}>
          {/*Role*/}
          <div className="">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              I am a *
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                className={`p-4 rounded-lg border-2 transition-all ${
                  formData.role === "careseeker"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                type="button"
                onClick={() => handleRoleChange("careseeker")}
              >
                <HeartPulse className="w-8 h-8 mx-auto mb-2" />
                <div className="font-medium">Careseeker</div>
                <div className="text-xs text-gray-500">Seeking Care</div>
              </button>
              <button
                className={`p-4 rounded-lg border-2 transition-all ${
                  formData.role === "caretaker"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                type="button"
                onClick={() => handleRoleChange("caretaker")}
              >
                <HeartHandshake className="w-8 h-8 mx-auto mb-2" />
                <div className="font-medium">Caretaker</div>
                <div className="text-xs text-gray-500">Providing Care</div>
              </button>
            </div>
            {formState.errors.role && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {formState.errors.role}
              </p>
            )}
          </div>
          {/*Full Name*/}
          <div className="">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                className={`w-full pl-10 pr-4 py-3 rounded-lg border ${
                  formState.errors.name ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors`}
                type="text"
                placeholder="Enter your full name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>
            {formState.errors.name && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {formState.errors.name}
              </p>
            )}
          </div>
          {/*Phone*/}
          <div className="">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone *
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                className={`w-full pl-10 pr-4 py-3 rounded-lg border ${
                  formState.errors.phone ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors`}
                type="tel"
                placeholder="Enter your phone number"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>
            {formState.errors.phone && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {formState.errors.phone}
              </p>
            )}
          </div>
          {/*Password*/}
          <div className="">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password *
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                className={`w-full pl-10 pr-12 py-3 rounded-lg border ${
                  formState.errors.password
                    ? "border-red-500"
                    : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors`}
                type={formState.showPassword ? "text" : "password"}
                placeholder="Enter your password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
              />
              <button
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                type="button"
                onClick={() =>
                  setFormState((prev) => ({
                    ...prev,
                    showPassword: !prev.showPassword,
                  }))
                }
              >
                {formState.showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>
            {formState.errors.password && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {formState.errors.password}
              </p>
            )}
          </div>
          {/*Email*/}
          <div className="">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email (Optional)
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                className={`w-full pl-10 pr-4 py-3 rounded-lg border ${
                  formState.errors.email ? "border-red-500" : "border-gray-300"
                } focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors`}
                type="email"
                placeholder="Enter your email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>
            {formState.errors.email && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {formState.errors.email}
              </p>
            )}
          </div>
          {/*Avatar*/}
          {/* <div className="">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Profile Picture (Optional)
            </label>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
                {formState.avatarPreview ? (
                  <img
                    className="w-full h-full object-cover"
                    src={formState.avatarPreview}
                    alt="Avatar Preview"
                  />
                ) : (
                  <User className="w-8 h-8 text-gray-400" />
                )}
              </div>
              <div className="flex-1">
                <input
                  className="hidden"
                  type="file"
                  id="avatar"
                  accept=".jpg, .jpeg, .png"
                  onChange={handleAvatarChange}
                />
                <label
                  className="cursor-pointer bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors flex items-center space-x-2"
                  htmlFor="avatar"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Photo</span>
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  JPG, PNG up to 5 MB
                </p>
              </div>
            </div>
            {formState.errors.avatar && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {formState.errors.avatar}
              </p>
            )}
          </div> */}
          {/*Submit Error*/}
          {formState.errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-700 text-sm flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                {formState.errors.submit}
              </p>
            </div>
          )}
          {/*Submit Button*/}
          <button
            className="w-full bg-linear-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            type="submit"
            disabled={formState.loading}
          >
            {formState.loading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                <span>Signing Up...</span>
              </>
            ) : (
              <span>Sign Up</span>
            )}
          </button>
          {/*Sign Up Link*/}
          <div className="text-center">
            <p className="text-gray-600">
              Already have an account?{" "}
              <a
                className="text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                onClick={() => navigate("/sign-in")}
              >
                Sign In
              </a>
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default SignUp;
