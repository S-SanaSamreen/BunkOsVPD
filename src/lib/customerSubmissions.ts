const API = process.env.NEXT_PUBLIC_API_URL;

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

function toSubmission(row: Record<string, unknown>): CustomerSubmission {
  return {
    id: row.id as string,
    type: row.type as SubmissionType,
    stationId: (row.station_id ?? row.stationId) as string,
    name: row.name as string,
    phone: row.phone as string,
    message: row.message as string,
    rating: row.rating as number | undefined,
    submittedAt: (row.submitted_at ?? row.submittedAt) as string,
    status: row.status as "new" | "reviewed",
  };
}

export async function getSubmissions(stationId?: string): Promise<CustomerSubmission[]> {
  const params = stationId ? `?stationId=${stationId}` : "";
  const res = await fetch(`${API}/submissions${params}`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.map(toSubmission);
}

export async function addSubmission(
  data: Omit<CustomerSubmission, "id" | "submittedAt" | "status">
): Promise<CustomerSubmission> {
  const res = await fetch(`${API}/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return toSubmission(await res.json());
}

export async function markReviewed(id: string): Promise<void> {
  await fetch(`${API}/submissions/${id}/review`, { method: "PATCH" });
}
