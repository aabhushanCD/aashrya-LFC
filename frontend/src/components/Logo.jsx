import React from "react";
import { Heart } from "lucide-react";

const Logo = () => {
  return (
    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-teal-500">
      <Heart className="w-6 h-6 text-white" />
    </div>
  );
};

export default Logo;
