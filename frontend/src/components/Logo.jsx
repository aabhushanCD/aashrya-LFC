import { Heart } from "lucide-react";

const Logo = () => {
  return (
    <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-linear-to-br from-emerald-400 to-teal-500">
      <Heart className="w-6 h-6 text-white" />
    </div>
  );
};

export default Logo;
