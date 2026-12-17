import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { CheckCircle2, Crosshair, Loader2, MapPin } from "lucide-react";
import { Field } from "@/shared/components/ui";
import { locationService } from "@/features/location/services/locationService";
import { getErrorMessage } from "@/shared/utils/errors";
import type { LocationData, LocationPayload } from "@/features/location/types/location";
import type { NumericValue } from "@/shared/types/api";

interface LocationFormProps {
  initialLocation?: Partial<LocationData>;
  onSave: (payload: LocationPayload) => void | Promise<void>;
  saving?: boolean;
  idPrefix?: string;
}

interface LocationFormState {
  address: string;
  latitude: NumericValue;
  longitude: NumericValue;
}

function LocationForm({
  initialLocation = {},
  onSave,
  saving = false,
  idPrefix = "location",
}: LocationFormProps) {
  const [form, setForm] = useState<LocationFormState>({
    address: initialLocation.address || "",
    latitude: initialLocation.latitude ?? "",
    longitude: initialLocation.longitude ?? "",
  });
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [detected, setDetected] = useState(false);

  const busy = locating || resolving;

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location access is not supported by this browser.");
      return;
    }

    setLocating(true);
    setDetected(false);

    navigator.geolocation.getCurrentPosition(
      async (position: GeolocationPosition) => {
        const latitude = Number(position.coords.latitude.toFixed(6));
        const longitude = Number(position.coords.longitude.toFixed(6));

        setForm((previous) => ({ ...previous, latitude, longitude }));
        setLocating(false);
        setResolving(true);

        try {
          const resolved = await locationService.resolve(latitude, longitude);
          setForm((previous) => ({
            ...previous,
            address: resolved.address || previous.address,
          }));
          setDetected(true);
          toast.success(`Location detected: ${resolved.address}`);
        } catch (error) {
          toast.error(
            getErrorMessage(
              error,
              "Coordinates added, but we could not detect the address. Please enter it manually.",
            ),
          );
        } finally {
          setResolving(false);
        }
      },
      () => {
        setLocating(false);
        toast.error("We couldn't access your location. You can enter coordinates manually.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.address.trim() || form.latitude === "" || form.longitude === "") {
      toast.error("Address, latitude, and longitude are all required.");
      return;
    }
    onSave({
      address: form.address.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Field
          label="Address, area, or city"
          htmlFor={`${idPrefix}-address`}
          hint={
            detected
              ? "Detected from your coordinates. You can edit this before saving."
              : "Enter a nearby area or use your current location to detect it automatically."
          }
        >
          <input
            id={`${idPrefix}-address`}
            className="input"
            placeholder="e.g. Baneshwor, Kathmandu"
            value={form.address}
            onChange={(event) => {
              setForm({ ...form, address: event.target.value });
              setDetected(false);
            }}
          />
        </Field>
        {detected && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 size={14} /> Address filled from your current coordinates
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Latitude" htmlFor={`${idPrefix}-latitude`}>
          <input
            id={`${idPrefix}-latitude`}
            type="number"
            step="any"
            className="input"
            placeholder="27.7172"
            value={form.latitude}
            onChange={(event) => setForm({ ...form, latitude: event.target.value })}
          />
        </Field>
        <Field label="Longitude" htmlFor={`${idPrefix}-longitude`}>
          <input
            id={`${idPrefix}-longitude`}
            type="number"
            step="any"
            className="input"
            placeholder="85.3240"
            value={form.longitude}
            onChange={(event) => setForm({ ...form, longitude: event.target.value })}
          />
        </Field>
      </div>

      {resolving && (
        <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-3 text-sm font-medium text-blue-700">
          <Loader2 size={16} className="animate-spin" />
          Finding the city and area for these coordinates...
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={useCurrentLocation} disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={16} />}
          {locating ? "Getting your location..." : resolving ? "Finding address..." : "Use current location"}
        </button>
        <button type="submit" className="btn-primary" disabled={saving || busy}>
          <MapPin size={16} />
          {saving ? "Saving..." : "Save location"}
        </button>
      </div>
    </form>
  );
}

export default LocationForm;
