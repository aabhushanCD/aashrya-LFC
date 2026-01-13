import React from "react";
import { Heart } from "lucide-react";

const Header = () => {
  return (
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between h-16">
        {/*Logo*/}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">Aashram</span>
        </div>
        <div className="flex items-center space-x-3">
          <a
            href="/sign-in"
            className="text-gray-600 hover:text-gray-900 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-gray-500"
          >
            Sign In
          </a>
          <a
            href="/sign-up"
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-sm hover:shadow-md"
          >
            Sign Up
          </a>
        </div>
      </div>
    </div>
  );
};

export default Header;
