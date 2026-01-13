import React from "react";
import { MapPin, Search as SearchIcon } from "lucide-react";

const Search = ({ filters, handleFilterChange }) => {
  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl shadow-gray-200 border border-white/20 p-4 lg:p-8 mb-6 lg:mb-8">
      <div className="flex flex-col gap-4 lg:gap-6">
        <div className="text-center lg:text-left">
          <h1 className="text-2xl lg:text-2xl font-semibold text-gray-900 mb-2">
            Compassionate Elder Care You Can Trust
          </h1>
          <p className="text-gray-600 text-sm lg:text-base">
            Find experienced caretakers dedicated to providing safe, respectful,
            and personalized care for your loved ones.
          </p>
        </div>
        <div className="flex flex-col lg:flex-row gap-3 lg:gap-4">
          <div className="flex-1 relative">
            <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 z-[1]" />
            <input
              type="text"
              placeholder="Search caretakers by name or service"
              className="w-full pl-12 pr-4 py-2 lg:py-2.5 border border-gray-200 rounded-xl lg:rounded-xl outline-0 text-base bg-white/50 backdrop-blur-sm"
            />
          </div>
          <div className="relative min-w-0 lg:min-w-[200px]">
            <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 z-[1]" />
            <input
              type="text"
              placeholder="Enter location"
              className="w-full pl-12 pr-4 py-2 lg:py-2.5 border border-gray-200 rounded-xl lg:rounded-xl outline-0 text-base bg-white/50 backdrop-blur-sm"
            />
          </div>
          <button
            className="group relative inline-flex items-center justify-center
    h-12 lg:h-[44px]
    px-8 lg:px-10
    bg-linear-to-r from-emerald-500 to-teal-500
    hover:from-emerald-600 hover:to-teal-600
    text-white text-sm lg:text-base font-semibold
    rounded-xl
    transition-all duration-200
    shadow-lg shadow-emerald-500/25
    hover:shadow-emerald-600/30
    active:scale-[0.98]
    focus:outline-none focus:ring-4 focus:ring-emerald-500/20
    overflow-hidden"
          >
            <span className="relative z-10">Find Caretakers</span>

            {/* Shimmer */}
            <span
              className="absolute inset-0 bg-linear-to-r from-white/0 via-white/20 to-white/0 
    -translate-x-full group-hover:translate-x-full transition-transform duration-700"
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Search;
