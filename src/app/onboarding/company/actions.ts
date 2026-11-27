"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";
import { getSessionContext } from "@/lib/auth/session";
import { getCompanyMembership } from "@/lib/auth/tenant";
import { getPrisma } from "@/lib/db/client";
import { businessTypes, getLogoError, storeCounts } from "./company-profile";

type CompanyFormState =
  { organizationId: string; logoUploadFailed?: true } | { error: string } | null;

const companySchema = z.object({
  name: z.string().trim().min(1, "Enter your company name.").max(200),
  businessType: z.enum(businessTypes, { error: "Select a business type." }),
  storeCount: z.enum(storeCounts, { error: "Select the number of stores." }),
  city: z.string().trim().min(1, "Enter the city of your head office.").max(120),
  phone: z
    .string()
    .trim()
    .max(32)
    .transform((value) => value.replace(/[\s()-]/g, "").replace(/^\+91/, ""))
    .pipe(z.union([z.literal(""), z.string().regex(/^\d{10}$/, "Enter a 10-digit phone number.")])),
  reportEmail: z
    .string()
    .trim()
    .max(254)
    .pipe(z.union([z.literal(""), z.email()])),
  consent: z.literal("on", { error: "Accept the terms and privacy policy to continue." }),
});

export async function createCompany(
  _previous: CompanyFormState,
  formData: FormData,
): Promise<CompanyFormState> {
  const session = await getSessionContext();
  if (!session) return { error: "Sign in to create your company." };
  if (session.orgId) return { error: "Your account already belongs to a company." };

  const profile = companySchema.safeParse({
    name: formData.get("name"),
    businessType: formData.get("businessType"),
    storeCount: formData.get("storeCount"),
    city: formData.get("city"),
    phone: formData.get("phone") ?? "",
    reportEmail: formData.get("reportEmail") ?? "",
    consent: formData.get("consent"),
  });
  if (!profile.success) return { error: profile.error.issues[0].message };

  const logo = formData.get("logo");
  if (typeof logo === "string") return { error: "Choose an image for the company logo." };
  const logoError = getLogoError(logo);
  if (logoError) return { error: logoError };

  try {
    const clerk = await clerkClient();
    const { name, businessType, storeCount, city, phone, reportEmail } = profile.data;
    const result = await getPrisma().$transaction(
      async (tx) => {
        // Concurrent onboarding submissions must check membership and create in order.
        await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtextextended(${`storescan-company:${session.userId}`}, 0))::text
      `;

        const membership = await getCompanyMembership(clerk, session.userId);
        if (membership.status !== "no-company") {
          return {
            error: "Your account already belongs to a company. Reload this page to continue.",
          };
        }

        const organization = await clerk.organizations.createOrganization({
          name,
          createdBy: session.userId,
          privateMetadata: {
            companyProfile: {
              businessType,
              storeCount,
              headOfficeCity: city,
              phone: phone ? `+91${phone}` : null,
              reportEmail:
                reportEmail ||
                (await clerk.users.getUser(session.userId)).primaryEmailAddress?.emailAddress ||
                null,
              termsAcceptedAt: new Date().toISOString(),
            },
          },
        });
        return { organizationId: organization.id };
      },
      { timeout: 20_000 },
    );
    if (!result.organizationId || !logo?.name) return result;

    try {
      await clerk.organizations.updateOrganizationLogo(result.organizationId, {
        file: logo,
        uploaderUserId: session.userId,
      });
    } catch {
      return { organizationId: result.organizationId, logoUploadFailed: true };
    }
    return result;
  } catch (error) {
    console.log("Error", error);
    return { error: "Company setup could not be completed. Reload this page before trying again." };
  }
}
