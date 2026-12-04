import { redirect } from "next/navigation";

export default function ManagerLubricantsRedirectPage() {
  redirect("/manager/inventory?tab=lubricants");
}
