import { AdminLoginForm } from "@/components/auth/AdminLoginForm";

export const metadata = {
  title: "Admin Login",
  description: "Sign in to the Aapka Credit operations admin dashboard",
};

export default function AdminDashboardLoginPage() {
  return <AdminLoginForm />;
}
