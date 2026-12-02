const DAY_SECONDS = 24 * 60 * 60;
export const TRIAL_DAYS = 14;
export const CHECKOUT_VALIDITY_SECONDS = DAY_SECONDS;

export function firstBillingTime(createdAt: Date) {
  return Math.floor(createdAt.getTime() / 1000) + TRIAL_DAYS * DAY_SECONDS;
}

export const billingDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "Asia/Kolkata",
});
