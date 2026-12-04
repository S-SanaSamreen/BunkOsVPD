import { redirect } from "next/navigation";

export default function ManagerVariancesRedirectPage() {
  redirect("/manager/verification?tab=variances");
}
