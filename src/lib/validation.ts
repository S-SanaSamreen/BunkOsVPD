/**
 * Validates an Indian mobile number (10 digits starting with 6–9).
 * Accepts optional +91 country code, leading 0, spaces, or dashes.
 */
export function isValidMobileNumber(value: string): boolean {
  const cleaned = value.replace(/[\s\-()]/g, "");
  const normalized = cleaned.replace(/^(\+91|91|0)/, (match) =>
    cleaned.length - match.length === 10 ? "" : match
  );
  return /^[6-9]\d{9}$/.test(normalized);
}

export const MOBILE_VALIDATION_MESSAGE =
  "Enter a valid 10-digit mobile number (starting with 6–9).";
