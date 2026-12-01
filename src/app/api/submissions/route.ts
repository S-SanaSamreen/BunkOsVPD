import { NextRequest, NextResponse } from "next/server";
import { CustomerSubmission } from "@/lib/customerSubmissions";

// Server-side in-memory store — shared across all devices hitting the same server
const submissions: CustomerSubmission[] = [];

export async function GET() {
  return NextResponse.json(submissions);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const submission: CustomerSubmission = {
    ...body,
    id: `sub-${Date.now()}`,
    submittedAt: new Date().toISOString(),
    status: "new",
  };
  submissions.unshift(submission);
  return NextResponse.json(submission, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const { id } = await req.json();
  const idx = submissions.findIndex((s) => s.id === id);
  if (idx !== -1) submissions[idx].status = "reviewed";
  return NextResponse.json({ ok: true });
}
