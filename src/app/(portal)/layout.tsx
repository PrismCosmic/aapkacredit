import { redirect } from "next/navigation";
import { CustomerPortalShell } from "@/components/layout/CustomerPortalShell";
import { fetchCustomerMe, fetchCustomerNotifications } from "@/lib/customerApi";
import { getCustomerSession } from "@/lib/auth";

export default async function CustomerPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCustomerSession();
  if (!session) {
    redirect("/user/login");
  }

  const [meRes, notifRes] = await Promise.all([
    fetchCustomerMe(),
    fetchCustomerNotifications(),
  ]);

  return (
    <CustomerPortalShell
      user={meRes.data}
      notifications={notifRes.notifications}
    >
      {children}
    </CustomerPortalShell>
  );
}
