export type SubmissionType = "complaint" | "feedback";

export interface CustomerSubmission {
  id: string;
  type: SubmissionType;
  stationId: string;
  name: string;
  phone: string;
  message: string;
  rating?: number;
  submittedAt: string;
  status: "new" | "reviewed";
}

export async function getSubmissions(): Promise<CustomerSubmission[]> {
  const res = await fetch("/api/submissions", { cache: "no-store" });
  if (!res.ok) return [];
  return res.json();
}

export async function addSubmission(
  data: Omit<CustomerSubmission, "id" | "submittedAt" | "status">
): Promise<CustomerSubmission> {
  const res = await fetch("/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function markReviewed(id: string): Promise<void> {
  await fetch("/api/submissions", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
}
