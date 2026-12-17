import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Trash2, Upload } from "lucide-react";
import { Avatar } from "@/shared/components/ui";
import { useAuth } from "@/features/auth/context/AuthContext";
import { profileService } from "@/features/profile/services/profileService";
import { getErrorMessage } from "@/shared/utils/errors";

interface AvatarUploadProps {
  name: string;
  avatarUrl?: string | null;
}

function AvatarUpload({ name, avatarUrl }: AvatarUploadProps) {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["account-me"] }),
      queryClient.invalidateQueries({ queryKey: ["user-profile"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-user"] }),
      queryClient.invalidateQueries({ queryKey: ["caretaker-search"] }),
    ]);
    await refreshUser();
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile photo must be 5 MB or smaller.");
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Only JPG and PNG files are supported.");
      return;
    }

    setUploading(true);
    try {
      await profileService.uploadAvatar(file);
      await refresh();
      toast.success("Profile photo updated.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not upload your profile photo."));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      await profileService.removeAvatar();
      await refresh();
      toast.success("Profile photo removed.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not remove your profile photo."));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={name} size="lg" src={avatarUrl} />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
          <button
            type="button"
            className="btn-secondary h-9 px-3 text-xs"
            onClick={() => inputRef.current?.click()}
            disabled={uploading || removing}
          >
            <Upload size={14} /> {uploading ? "Uploading..." : avatarUrl ? "Change photo" : "Upload photo"}
          </button>
          {avatarUrl && (
            <button
              type="button"
              className="btn-ghost h-9 px-3 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              onClick={handleRemove}
              disabled={uploading || removing}
            >
              <Trash2 size={14} /> {removing ? "Removing..." : "Remove"}
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">JPG or PNG, up to 5 MB.</p>
      </div>
    </div>
  );
}

export default AvatarUpload;
