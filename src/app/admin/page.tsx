import StaffCommandCenter from "@/components/StaffCommandCenter";
import { isStaffAuthenticated } from "@/lib/admin-auth";

export default async function AdminPage() {
  const authed = await isStaffAuthenticated();
  return <StaffCommandCenter initialAuthenticated={authed} />;
}
