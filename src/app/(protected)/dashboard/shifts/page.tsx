import SessionGuard from "@/components/SessionGuard";
import ShiftManagementClient from "./ShiftManagementClient";

export default function ShiftsPage() {
  return (
    <SessionGuard mode="none">
      <ShiftManagementClient
        timeZone={process.env.HOSPITAL_TIME_ZONE || "Africa/Lagos"}
      />
    </SessionGuard>
  );
}
