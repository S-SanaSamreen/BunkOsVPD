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

const KEY = "bunkos_customer_submissions";

export function getSubmissions(): CustomerSubmission[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function addSubmission(data: Omit<CustomerSubmission, "id" | "submittedAt" | "status">): CustomerSubmission {
  const submission: CustomerSubmission = {
    ...data,
    id: `sub-${Date.now()}`,
    submittedAt: new Date().toISOString(),
    status: "new",
  };
  const all = getSubmissions();
  all.unshift(submission);
  localStorage.setItem(KEY, JSON.stringify(all));
  return submission;
}

export function markReviewed(id: string) {
  const all = getSubmissions().map((s) => (s.id === id ? { ...s, status: "reviewed" as const } : s));
  localStorage.setItem(KEY, JSON.stringify(all));
}
