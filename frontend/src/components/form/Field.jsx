import React from "react";

const Field = ({ label, required = false, icon: Icon, type, placeholder }) => {
  return (
    <div className="space-y-2">
      <label className=" text-xs font-semibold text-slate-700 tracking-wide ">
        {label} {required && "*"}
      </label>
      <div className="relative">
        {Icon && (
          <div className={``}>
            <Icon className="w-5 h-5" />
          </div>
        )}
        <input
          className="text-sm font-medium h-12 border-2 border-slate-200 rounded-2xl"
          type={type}
          placeholder={placeholder}
        />
      </div>
    </div>
  );
};

export default Field;
