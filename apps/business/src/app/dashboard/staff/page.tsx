// app/dashboard/staff/page.tsx
// Legacy route — "Staff" was renamed to "Team". Redirect to keep old links working.
import { redirect } from "next/navigation";

export default function StaffRedirect() {
  redirect("/dashboard/team");
}
