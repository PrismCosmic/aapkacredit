import { AapkaLoader } from "@/components/ui/AapkaLoader";

export default function PortalLoading() {
  return (
    <AapkaLoader
      size="lg"
      fullScreen
      label="Loading AapkaCredit Portal"
      sublabel="256-bit TLS encrypted borrower workspace"
    />
  );
}
