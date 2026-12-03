import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/auth";

export default async function UserEntryPage() {
  const session = await getCustomerSession();
  if (session) {
    redirect("/user/dashboard");
  }
  redirect("/user/login");
}
