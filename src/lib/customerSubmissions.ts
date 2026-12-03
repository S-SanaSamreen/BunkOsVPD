import { apiClient, buildQueryString } from "@/lib/api/client";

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

export async function getSubmissions(
  stationId?: string
): Promise<CustomerSubmission[]> {
  try {
    return await apiClient.get<CustomerSubmission[]>(
      `/feedback/submissions${buildQueryString({ stationId })}`
    );
  } catch {
    return [];
  }
}

export async function addSubmission(
  data: Omit<CustomerSubmission, "id" | "submittedAt" | "status">
): Promise<CustomerSubmission> {
  return apiClient.post<CustomerSubmission>("/feedback/submissions", data, {
    skipAuth: true,
  });
}

export async function markReviewed(id: string): Promise<void> {
  await apiClient.patch(`/feedback/submissions/${id}/review`);
}
