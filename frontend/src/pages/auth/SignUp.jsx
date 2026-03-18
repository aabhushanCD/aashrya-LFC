import { useState } from "react";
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
  Loader,
} from "lucide-react";
import { validatePhone, validatePassword } from "../../utils/helper";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { toast } from "react-toastify";

const SignUp = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    role: "",
    name: "",
    phone: "",
    password: "",
    email: "",
  });

  const [formState, setFormState] = useState({
    loading: false,
    errors: {},
    showPassword: false,
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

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

  const validateForm = () => {
    const errors = {
      name: !formData.name ? "Enter full name" : "",
      phone: validatePhone(formData.phone),
      password: validatePassword(formData.password),
      role: !formData.role ? "Select a role" : "",
    };

    Object.keys(errors).forEach((key) => {
      if (!errors[key]) delete errors[key];
    });

    setFormState((prev) => ({ ...prev, errors }));

    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setFormState((prev) => ({ ...prev, loading: true }));

    try {
      const success = await authService.register(formData);
      console.log(success);
      if (success) {
        toast.success("Account created successfully!");

        navigate("/sign-in");
      }
    } catch (error) {
      setFormState((prev) => ({
        ...prev,
        errors: {
          submit:
            error.response?.data?.message ||
            "Registration failed. Please try again.",
        },
      }));
    } finally {
      setFormState((prev) => ({
        ...prev,
        loading: false,
      }));
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-10">
      <motion.div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Create Account</h1>
          <p className="text-gray-500 text-sm mt-1">
            Sign up to create your account
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {/* Role Selection */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              I am a *
            </label>

            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                type="button"
                onClick={() => handleRoleChange("careseeker")}
                className={`p-4 rounded-xl border text-sm transition ${
                  formData.role === "careseeker"
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <HeartPulse className="mx-auto mb-2" size={24} />
                Careseeker
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange("caretaker")}
                className={`p-4 rounded-xl border text-sm transition ${
                  formData.role === "caretaker"
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <HeartHandshake className="mx-auto mb-2" size={24} />
                Caretaker
              </button>
            </div>

            {formState.errors.role && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle size={14} className="mr-1" />
                {formState.errors.role}
              </p>
            )}
          </div>

          {/* Name */}
          <InputField
            icon={User}
            placeholder="Full Name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            error={formState.errors.name}
          />

          {/* Phone */}
          <InputField
            icon={Phone}
            placeholder="Phone Number"
            name="phone"
            value={formData.phone}
            onChange={handleInputChange}
            error={formState.errors.phone}
          />

          {/* Password */}
          <div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />

              <input
                type={formState.showPassword ? "text" : "password"}
                placeholder="Password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className={`w-full pl-10 pr-10 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${
                  formState.errors.password
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />

              <button
                type="button"
                onClick={() =>
                  setFormState((prev) => ({
                    ...prev,
                    showPassword: !prev.showPassword,
                  }))
                }
                className="absolute right-3 top-3 text-gray-400"
              >
                {formState.showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            {formState.errors.password && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <AlertCircle size={14} className="mr-1" />
                {formState.errors.password}
              </p>
            )}
          </div>

          {/* Email */}
          <InputField
            icon={Mail}
            placeholder="Email (optional)"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
          />

          {/* Submit Error */}
          {formState.errors.submit && (
            <div className="bg-red-50 border border-red-200 p-3 rounded-lg text-red-600 text-sm flex items-center">
              <AlertCircle size={16} className="mr-2" />
              {formState.errors.submit}
            </div>
          )}

          {/* Button */}
          <button
            type="submit"
            disabled={formState.loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-medium flex justify-center items-center gap-2 transition"
          >
            {formState.loading ? (
              <>
                <Loader className="animate-spin" size={18} />
                Signing Up...
              </>
            ) : (
              "Sign Up"
            )}
          </button>

          {/* Login Link */}
          <p className="text-center text-sm text-gray-500">
            Already have an account?{" "}
            <span
              onClick={() => navigate("/sign-in")}
              className="text-indigo-600 font-medium cursor-pointer"
            >
              Sign In
            </span>
          </p>
        </form>
      </motion.div>
    </div>
  );
};

const InputField = ({ icon: Icon, error, ...props }) => (
  <div>
    <div className="relative">
      <Icon className="absolute left-3 top-3 text-gray-400" size={18} />
      <input
        {...props}
        className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${
          error ? "border-red-500" : "border-gray-300"
        }`}
      />
    </div>

    {error && (
      <p className="text-red-500 text-sm mt-1 flex items-center">
        <AlertCircle size={14} className="mr-1" />
        {error}
      </p>
    )}
  </div>
);

export default SignUp;
