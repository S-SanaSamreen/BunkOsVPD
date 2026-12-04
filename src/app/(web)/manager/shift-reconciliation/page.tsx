import { redirect } from "next/navigation";

export default function ManagerShiftReconciliationRedirectPage() {
  redirect("/manager/sales?tab=shift-reconciliation");
}
