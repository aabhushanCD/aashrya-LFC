import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import authService from "../../services/authService";
import {
  Heart,
  Phone,
  Lock,
  ArrowRight,
  Mail,
  User,
  UserCheck,
  ChevronDown,
  Eye,
  EyeOff,
  Upload,
} from "lucide-react";
import { useAuth } from "../../store/AuthContex";
import Logo from "../../components/Logo";
import Card from "../../components/Card";

const SignUp = () => {
  const [phone, setPhone] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!phone || !name || !email || !password || !confirmPassword || !role) {
      setError("All fields are mandatory.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!role) {
      setError("Please select a role.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const { token, user } = await authService.signUp(
        phone,
        name,
        email,
        password,
        role
      );
      signUp(user, token);
      toast.success("Signed up successfully! Please Login.");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to sign up. Please try again.");
      toast.error(err.message || "Failed to sign up.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <Logo />
      <h1 className="text-2xl font-medium text-slate-900 tracking-tight mb-2">
        Sign Up
      </h1>
      <p className="text-slate-500 text-sm"> Sign up to create an account</p>

      {/*Form*/}
      <div className="space-y-5">
        {/* Role Selection Cards */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700 tracking-wide">
            Role *
          </label>

          <div className="grid grid-cols-2 gap-4">
            {/* Care Seeker Card */}
            <button
              type="button"
              onClick={() => setRole("careseeker")}
              className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200
              ${
                role === "careseeker"
                  ? "border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-500/10"
                  : "border-slate-200 bg-slate-50 hover:border-emerald-400"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 flex items-center justify-center rounded-xl
                  ${
                    role === "careseeker"
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <User className="w-5 h-5" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Care Seeker
                  </p>
                  <p className="text-xs text-slate-500">
                    Looking for care & support
                  </p>
                </div>
              </div>
            </button>

            {/* Care Taker Card */}
            <button
              type="button"
              onClick={() => setRole("caretaker")}
              className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200
              ${
                role === "caretaker"
                  ? "border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-500/10"
                  : "border-slate-200 bg-slate-50 hover:border-emerald-400"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 flex items-center justify-center rounded-xl
                  ${
                    role === "caretaker"
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <User className="w-5 h-5" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Care Taker
                  </p>
                  <p className="text-xs text-slate-500">
                    Provide care & assistance
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>
        {/* Profile Picture Field */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 tracking-wide">
            Profile Picture
          </label>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              {/* Avatar Circle with User Icon */}
              <div className="w-16 h-16 rounded-full border-2 border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center flex-shrink-0">
                {profilePicture ? (
                  <img
                    src={URL.createObjectURL(profilePicture)}
                    alt="Profile Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-slate-400" />
                )}
              </div>

              {/* Upload Button */}
              <label className="flex-1 cursor-pointer bg-slate-100 text-slate-700 text-sm font-medium py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-200 transition-colors duration-200 flex items-center justify-center gap-2">
                <Upload className="w-4 h-4" /> {/* Icon next to text */}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProfilePicture(e.target.files[0])}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/*Name Field*/}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700  tracking-wide">
            Name *
          </label>
          <div className="relative group">
            <div
              className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                focusedField === "name" ? "text-emerald-500" : "text-slate-400"
              }`}
            >
              <User className="h-5 w-5" strokeWidth={2} />
            </div>
            <input
              type="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onFocus={() => setFocusedField("name")}
              onBlur={() => setFocusedField(null)}
              className="w-full h-12 pl-12 pr-4 border-2 border-slate-200 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all duration-200 focus:outline-none focus:border-emerald-500 focus:bg-white focus:shadow-lg focus:shadow-emerald-500/10"
              placeholder="Enter your full name"
            />
          </div>
        </div>
        {/*Phone Field*/}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 tracking-wide">
            Phone *
          </label>
          <div className="relative group">
            <div
              className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                focusedField === "phone" ? "text-emerald-500" : "text-slate-400"
              }`}
            >
              <Phone className="h-5 w-5" strokeWidth={2} />
            </div>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onFocus={() => setFocusedField("phone")}
              onBlur={() => setFocusedField(null)}
              className="w-full h-12 pl-12 pr-4 border-2 border-slate-200 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all duration-200 focus:outline-none focus:border-emerald-500 focus:bg-white focus:shadow-lg focus:shadow-emerald-500/10"
              placeholder="Enter your phone number"
            />
          </div>
        </div>
        {/*Email Field*/}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700  tracking-wide">
            Email *
          </label>
          <div className="relative group">
            <div
              className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                focusedField === "email" ? "text-emerald-500" : "text-slate-400"
              }`}
            >
              <Mail className="h-5 w-5" strokeWidth={2} />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => setFocusedField("email")}
              onBlur={() => setFocusedField(null)}
              className="w-full h-12 pl-12 pr-4 border-2 border-slate-200 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all duration-200 focus:outline-none focus:border-emerald-500 focus:bg-white focus:shadow-lg focus:shadow-emerald-500/10"
              placeholder="Enter your email"
            />
          </div>
        </div>
        {/*Password Field*/}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 tracking-wide">
            Password *
          </label>
          <div className="relative group">
            <div
              className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                focusedField === "password"
                  ? "text-emerald-500"
                  : "text-slate-400"
              }`}
            >
              <Lock className="" strokeWidth={2} />
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocusedField("password")}
              onBlur={() => setFocusedField(null)}
              className="w-full h-12 pl-12 pr-4 border-2 border-slate-200 rounded-xl bg-slate-50/50 text-slate-900 placeholder-slate-400 text-sm font-medium transition-all duration-200 focus:outline-none focus:border-emerald-500 focus:bg-white focus:shadow-lg focus:shadow-emerald-500/10"
              placeholder="Enter password"
            />
          </div>
        </div>

        {/*Error Message*/}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3">
            <p className="text-xs text-red-600 font-medium text-center">
              {error}
            </p>
          </div>
        )}
        {/*Submit Button*/}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="group relative w-full h-12 bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 active:scale-[0.98] text-white text-sm font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-emerald-50/25 overflow-hidden"
        >
          <span className="relative z-10 flex items-center justify-center gap-2">
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Signing up...
              </>
            ) : (
              <>
                Sign Up{" "}
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200"
                  strokeWidth={2.5}
                />{" "}
              </>
            )}
          </span>
          <div className="absolute inset-0 bg-linear-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
        </button>
      </div>
      {/*Footer*/}
      <div className="mt-8 pt-6 border-t border-slate-200/60">
        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            to="/sign-in"
            className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors duration-200"
          >
            Sign In
          </Link>
        </p>
      </div>
    </>
  );
};

export default SignUp;
