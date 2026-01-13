import React from "react";
import { Heart } from "lucide-react";

const Header = () => {
  return (
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between h-16">
        {/*Logo*/}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/25 flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" strokeWidth={2} />
          </div>
          <span className="text-xl font-bold text-gray-900">Aashram</span>
        </div>
        <div className="flex items-center space-x-3">
          <a
            href="/sign-in"
            className="text-gray-600 hover:text-gray-900 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-gray-100"
          >
            Sign In
          </a>
          <a
            href="/sign-up"
            className="group relative inline-flex items-center justify-center h-10 px-6
  bg-linear-to-r from-emerald-500 to-teal-500
  hover:from-emerald-600 hover:to-teal-600
  text-white text-sm font-semibold rounded-xl
  transition-all duration-200
  shadow-lg shadow-emerald-500/25
  hover:shadow-emerald-600/30
  active:scale-[0.98]
  overflow-hidden"
          >
            Sign Up
            <span className="absolute inset-0 bg-linear-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
          </a>
        </div>
      </div>
    </div>
  );
};

export default Header;
