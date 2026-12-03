import { apiFetch } from "@/lib/api/client";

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
  try {
    return await apiFetch<CustomerSubmission[]>("/submissions", { cache: "no-store" });
  } catch {
    return [];
  }
}

export async function addSubmission(
  data: Omit<CustomerSubmission, "id" | "submittedAt" | "status">
): Promise<CustomerSubmission> {
  return apiFetch<CustomerSubmission>("/submissions", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify(data),
  });
}

export async function markReviewed(id: string): Promise<void> {
  await apiFetch<CustomerSubmission>(`/submissions/${encodeURIComponent(id)}/review`, {
    method: "PATCH",
  });
}
