import { AapkaLoader } from "@/components/ui/AapkaLoader";

export default function RootLoading() {
  return (
    <AapkaLoader
      size="lg"
      fullScreen
      label="Connecting to AapkaCredit"
      sublabel="Preparing secure digital lending experience"
    />
  );
}
