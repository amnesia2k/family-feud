import { RequireHost } from "@/features/auth/require-host.tsx";
import { AdminDashboard } from "@/features/admin/admin-dashboard.tsx";

export const instant = false;

export default function AdminPage() {
  return (
    <RequireHost>
      <AdminDashboard />
    </RequireHost>
  );
}
