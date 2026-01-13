import React from "react";
import { Search as SearchIcon, ArrowRight } from "lucide-react";

const Hero = () => {
  return (
    <section className="pt-24 pb-16 bg-white min-h-screen flex items-center">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto text-center ">
          {/*Main Heading*/}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight pt-10">
            Find Trusted Care or{" "}
            <span className="block bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent mt-2">
              Meaningful Caregiving Work
            </span>
          </h1>
          {/*Subheading*/}
          <p className="text-xl md:text-xl text-gray-600 mb-12 max-w-2xl mx-auto leading-relaxed">
            Connecting compassionate caregivers with individuals and families
            who need reliable, personalized care. The right support or
            opportunity is just one step away.
          </p>
          {/*Buttons*/}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <button
              className="group relative flex items-center space-x-2 px-8 py-4 rounded-xl font-semibold text-lg text-white
    bg-linear-to-r from-emerald-500 to-teal-500
    hover:from-emerald-600 hover:to-teal-600
    active:scale-[0.98]
    transition-all duration-200
    shadow-lg shadow-emerald-50/25
    overflow-hidden"
            >
              <span className="relative z-10 flex items-center space-x-2">
                <SearchIcon className="w-5 h-5" />
                <span>Seek Care</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-200" />
              </span>
              {/* Animated overlay */}
              <div className="absolute inset-0 bg-linear-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            </button>
            <div className="flex items-center space-x-3">
              <a
                href=""
                className="text-gray-600 hover:text-gray-900 transition-all duration-200 px-8 py-4 rounded-lg hover:bg-gray-100 font-semibold  text-lg"
              >
                Give Care
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
