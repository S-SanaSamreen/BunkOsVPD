import { redirect } from "next/navigation";

export default function ManagerStaffRedirectPage() {
  redirect("/manager/attendants");
}
