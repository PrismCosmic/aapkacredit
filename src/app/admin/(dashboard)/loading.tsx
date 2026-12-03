import { AapkaLoader } from "@/components/ui/AapkaLoader";

export default function AdminDashboardLoading() {
  return (
    <AapkaLoader
      size="lg"
      fullScreen
      label="Loading Operations Console"
      sublabel="Fetching live underwriting & audit telemetry"
    />
  );
}
