import { Heart, Shield, LogOut } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const AsideBar = ({ sidebarOpen = true, navItems = [] }) => {
  return (
    <TooltipProvider delayDuration={100}>
      <aside
        className={cn(
          "flex flex-col h-screen bg-white border-r border-stone-100 transition-all duration-300 shrink-0",
          sidebarOpen ? "w-60" : "w-16",
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-600 shrink-0">
            <Heart size={16} className="text-white fill-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-stone-800 leading-tight truncate">
                CaringHands
              </p>
              <p className="text-xs text-stone-400 truncate">Care Platform</p>
            </div>
          )}
        </div>

        <Separator className="bg-stone-100" />

        {/* Role Badge */}
        <div className="px-3 pt-4 pb-2">
          {sidebarOpen ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
              <Shield size={13} className="text-emerald-600 shrink-0" />
              <span className="text-xs font-semibold text-emerald-700 truncate">
                Caretaker Mode
              </span>
            </div>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center justify-center w-9 h-9 bg-emerald-50 border border-emerald-100 rounded-lg mx-auto cursor-default">
                  <Shield size={15} className="text-emerald-600" />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                Caretaker Mode
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
          {navItems.map(({ label, icon: Icon, active, badge }) => {
            const button = (
              <button
                key={label}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors group",
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-stone-500 hover:bg-stone-50 hover:text-stone-800",
                )}
              >
                <Icon
                  size={17}
                  className={cn(
                    "shrink-0 transition-colors",
                    active
                      ? "text-emerald-600"
                      : "text-stone-400 group-hover:text-stone-600",
                  )}
                />
                {sidebarOpen && (
                  <>
                    <span
                      className={cn(
                        "text-sm flex-1 truncate",
                        active ? "font-semibold" : "font-medium",
                      )}
                    >
                      {label}
                    </span>
                    {badge && (
                      <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white text-[10px] h-5 min-w-5 px-1.5 rounded-full">
                        {badge}
                      </Badge>
                    )}
                  </>
                )}
              </button>
            );

            return !sidebarOpen ? (
              <Tooltip key={label}>
                <TooltipTrigger asChild>{button}</TooltipTrigger>
                <TooltipContent side="right" className="text-xs">
                  <span>{label}</span>
                  {badge && (
                    <Badge className="ml-2 bg-emerald-500 hover:bg-emerald-500 text-white text-[10px] h-4 px-1.5 rounded-full">
                      {badge}
                    </Badge>
                  )}
                </TooltipContent>
              </Tooltip>
            ) : (
              <span key={label}>{button}</span>
            );
          })}
        </nav>

        <Separator className="bg-stone-100" />

        {/* User Footer */}
        <div className="p-3">
          <div
            className={cn(
              "flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-stone-50 transition-colors cursor-pointer",
              !sidebarOpen && "justify-center px-0",
            )}
          >
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
              PK
            </div>

            {sidebarOpen && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-700 truncate leading-tight">
                    Priya Koirala
                  </p>
                  <p className="text-xs text-stone-400 truncate">
                    priya@email.com
                  </p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="p-1 rounded-lg text-stone-300 hover:text-rose-400 hover:bg-rose-50 transition-colors shrink-0">
                      <LogOut size={14} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="text-xs">
                    Sign out
                  </TooltipContent>
                </Tooltip>
              </>
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
};

export default AsideBar;
