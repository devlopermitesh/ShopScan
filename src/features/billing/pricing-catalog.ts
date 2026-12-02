export const pricingPlans = [
  {
    code: "starter",
    name: "Starter",
    footprint: "Up to 5 stores",
    audience: "For boutique brands and emerging retail outlets",
    monthly: 999,
    allocation: "20 dynamic QR standees",
    detail: "Four default QR channels per store",
    includes: [
      "Up to 5 store locations",
      "20 dynamic QR links",
      "Instagram, Facebook, Google Reviews, and Website",
      "Standard scan analytics and 30-day history",
      "Daily summary",
      "Printable QR assets",
    ],
    excludes: ["Multi-store comparisons", "Hourly rush-hour breakdown", "Enterprise API sync"],
  },
  {
    code: "growth",
    name: "Growth",
    footprint: "Up to 25 stores",
    audience: "For regional retail chains managing more locations",
    monthly: 2499,
    allocation: "100 dynamic QR standees",
    detail: "Editable links for every printed standee",
    includes: [
      "Up to 25 store locations",
      "100 dynamic QR links",
      "Four default channels and custom destinations",
      "Scan telemetry and 12 months of history",
      "Store leaderboard and branch comparisons",
      "Hourly scan patterns",
      "Weekly summary",
      "Printable QR assets",
      "Priority support",
    ],
    excludes: ["Dedicated account manager and custom SLA"],
  },
  {
    code: "business",
    name: "Business",
    footprint: "Larger fleets",
    audience: "For national retail chains and franchises",
    monthly: null,
    allocation: "Custom QR allocation",
    detail: "Multi-region retail fleet management",
    includes: [
      "Custom store and QR allocations",
      "Regional store groupings",
      "Enterprise API and webhooks",
      "POS and CRM integration options",
      "Store-manager access",
      "Dedicated account support",
      "Custom service commitments",
      "Printed standee procurement assistance",
    ],
    excludes: [],
  },
] as const;

export type PricingPlan = (typeof pricingPlans)[number];

export const yearlyPreviewMonths = 10;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPlanPrice(paise: number) {
  return inr.format(paise / 100);
}
