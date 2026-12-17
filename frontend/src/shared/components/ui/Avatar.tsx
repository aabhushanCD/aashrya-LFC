import { initials } from "@/shared/utils/format";

type AvatarSize = "sm" | "md" | "lg";

const avatarSizes: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-xl",
};

interface AvatarProps {
  name?: string;
  size?: AvatarSize;
  className?: string;
  src?: string | null;
}

export function Avatar({ name, size = "md", className = "", src }: AvatarProps) {
  const classes = `flex shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-indigo-600 font-bold text-white ${avatarSizes[size]} ${className}`;

  if (src) {
    return (
      <img
        src={src}
        alt={name ? `${name} profile photo` : "Profile photo"}
        className={`${classes} object-cover`}
      />
    );
  }

  return <div className={classes}>{initials(name)}</div>;
}
