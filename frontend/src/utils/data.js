import { LayoutDashboard, Plus } from "lucide-react";

const NAVIGATION_MENU = [
  {
    id: "careseeker",
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/careseeker",
  },
  { id: "post-create", name: "Create Post", icon: Plus, path: "post-create" },
];

export { NAVIGATION_MENU };
