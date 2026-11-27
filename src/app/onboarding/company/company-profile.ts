export const businessTypes = [
  "Fashion",
  "Food & beverage",
  "Grocery",
  "Beauty & wellness",
  "Electronics",
  "Home & lifestyle",
  "Other",
] as const;

export const storeCounts = ["1", "2–5", "6–25", "26–100", "100+"] as const;

export const planStepUrl = "/onboarding/company?step=plan";
export const logoTypes = ["image/png", "image/jpeg", "image/svg+xml"];

export function getLogoError(logo: File | null) {
  if (!logo || (logo.size === 0 && logo.name === "")) return null;
  if (!logo.size || !logoTypes.includes(logo.type)) return "Choose a PNG, JPG or SVG logo.";
  if (logo.size > 2 * 1024 * 1024) return "Choose a logo that is 2 MB or smaller.";
  return null;
}
