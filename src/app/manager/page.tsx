import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import Navbar from "@/components/Navbar";
import ManagerDashboard from "@/components/ManagerDashboard";

export const metadata: Metadata = {
  title: "Reviews",
};

export default async function ManagerPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }
  if (!isManagerRole(user.role)) {
    redirect("/employee");
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} />
      <ManagerDashboard managerName={user.name} />
    </div>
  );
}
