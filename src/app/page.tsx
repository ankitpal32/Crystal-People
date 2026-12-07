import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isManagerRole } from "@/lib/users";

export default async function HomePage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (isManagerRole(user.role)) {
    redirect("/manager");
  }

  redirect("/employee");
}
