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
} from "lucide-react";
import {
  Listbox,
  ListboxButton,
  ListboxOptions,
  ListboxOption,
} from "@headlessui/react";
import { useAuth } from "../../store/AuthContex";

const SignUp = () => {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="flex items-center justify-center min-h-screen bg-linear-to-br from-slate-50 via-white to-slate-50">
      <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px, transparent_1px)] bg-size-[16px_16px] opacity-30" />
      <div className="relative w-full max-w-md px-6">
        <div className="bg-white/80 backdrop-blur-xl border border-slate-200/60 rounded-3xl shadow-xl shadow-slate-200/50 p-10">
          {/*Header*/}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/25 mb-6">
              <Heart className="w-7 h-7 text-white" strokeWidth={2} />
            </div>
            <h1 className="text-2xl font-medium text-slate-900 tracking-tight mb-2">
              Sign Up
            </h1>
            <p className="text-slate-500 text-sm">
              {" "}
              Sign up to create an account
            </p>
          </div>
          {/*Form*/}
          <div className="space-y-5">
            {/*Phone Field*/}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Phone
              </label>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                    focusedField === "phone"
                      ? "text-emerald-500"
                      : "text-slate-400"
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
                  placeholder="Enter phone number"
                />
              </div>
            </div>
            {/*Name Field*/}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Name
              </label>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                    focusedField === "name"
                      ? "text-emerald-500"
                      : "text-slate-400"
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
                  placeholder="Enter name"
                />
              </div>
            </div>
            {/*Email Field*/}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Email
              </label>
              <div className="relative group">
                <div
                  className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                    focusedField === "email"
                      ? "text-emerald-500"
                      : "text-slate-400"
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
                  placeholder="Enter email"
                />
              </div>
            </div>
            {/*Password Field*/}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Password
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
            {/* Role Field */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Role
              </label>

              <Listbox value={role} onChange={setRole}>
                <div className="relative">
                  {/* Button */}
                  <ListboxButton
                    onFocus={() => setFocusedField("role")}
                    onBlur={() => setFocusedField(null)}
                    className="
          w-full h-12 pl-12 pr-10
          border-2 border-slate-200 rounded-xl
          bg-slate-50/50 text-slate-900 text-sm font-medium text-left
          transition-all duration-200
          focus:outline-none
          focus:border-emerald-500
          focus:bg-white
          focus:shadow-lg focus:shadow-emerald-500/10
          hover:border-emerald-400
          
        "
                  >
                    {/* Left Icon */}
                    <span
                      className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-200 ${
                        focusedField === "role"
                          ? "text-emerald-500"
                          : "text-slate-400"
                      }`}
                    >
                      <UserCheck className="h-5 w-5" strokeWidth={2} />
                    </span>

                    {/* Selected Value */}
                    <span>
                      {role
                        ? role === "careseeker"
                          ? "Care Seeker"
                          : "Care Taker"
                        : "Select a role"}
                    </span>

                    {/* Right Arrow */}
                    <span className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                      <ChevronDown className="h-5 w-5" strokeWidth={2} />
                    </span>
                  </ListboxButton>

                  {/* Dropdown */}
                  <ListboxOptions
                    className="
          absolute z-20 mt-2 w-full
          rounded-xl bg-white
          border border-slate-200
          shadow-xl shadow-slate-200/60
          overflow-hidden
          focus:outline-none
        "
                  >
                    <ListboxOption
                      value="careseeker"
                      className={({ active }) =>
                        `cursor-pointer px-4 py-3 text-sm font-medium transition-colors
             ${active ? "bg-emerald-50 text-emerald-700" : "text-slate-700"}`
                      }
                    >
                      Care Seeker
                    </ListboxOption>

                    <ListboxOption
                      value="caretaker"
                      className={({ active }) =>
                        `cursor-pointer px-4 py-3 text-sm font-medium transition-colors
             ${active ? "bg-emerald-50 text-emerald-700" : "text-slate-700"}`
                      }
                    >
                      Care Taker
                    </ListboxOption>
                  </ListboxOptions>
                </div>
              </Listbox>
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
        </div>
        {/*Subtle Footer Text*/}
        <p className="text-center text-xs text-slate-400 mt-6">
          By continuing, you agree to our Terms & Privacy Policy
        </p>
      </div>
    </div>
  );
};

export default SignUp;
