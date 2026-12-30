import { Shift } from "@/types/shift";

export function getShiftWindow(
  shift: Pick<Shift, "shiftDate" | "startTime" | "endTime">
): { start: Date; end: Date } | null {
  if (!shift.shiftDate) return null;
  const [y, m, d] = shift.shiftDate.split("-").map(Number);
  if (!y || !m || !d) return null;

  const parseHM = (
    t: string | undefined,
    fallbackH: number,
    fallbackM: number
  ): [number, number] => {
    if (!t) return [fallbackH, fallbackM];
    const parts = t.split(":").map(Number);
    return [
      Number.isFinite(parts[0]) ? parts[0] : fallbackH,
      Number.isFinite(parts[1]) ? parts[1] : fallbackM,
    ];
  };

  const [sh, sm] = parseHM(shift.startTime, 0, 0);
  const [eh, em] = parseHM(shift.endTime, 23, 59);

  const start = new Date(y, m - 1, d, sh, sm, 0, 0);
  const end = new Date(y, m - 1, d, eh, em, 59, 999);

  // Overnight shift (e.g. 22:00 - 06:00)
  if (eh < sh || (eh === sh && em < sm)) {
    end.setDate(end.getDate() + 1);
  }

  return { start, end };
}

export function isShiftWithinWindow(
  shift: Pick<Shift, "shiftDate" | "startTime" | "endTime">,
  now = new Date()
): boolean {
  const window = getShiftWindow(shift);
  if (!window) return false;
  return now >= window.start && now <= window.end;
}

export function isShiftExpired(
  shift: Pick<Shift, "status" | "shiftDate" | "startTime" | "endTime">,
  now = new Date()
): boolean {
  if (shift.status !== "Open" && shift.status !== "Scheduled") return false;
  const window = getShiftWindow(shift);
  if (!window) return false;
  return now > window.end;
}
