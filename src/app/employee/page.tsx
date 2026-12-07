import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";
import Navbar from "@/components/Navbar";
import EmployeeDashboard from "@/components/EmployeeDashboard";

export const metadata: Metadata = {
  title: "Your check-ins",
};

export default async function EmployeePage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }
  if (isManagerRole(user.role)) {
    redirect("/manager");
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} />
      <EmployeeDashboard
        employeeId={user.id}
        employeeName={user.name}
        department={user.department}
      />
    </div>
  );
}
