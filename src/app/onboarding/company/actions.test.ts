import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionContext } from "@/lib/auth/session";
import { createCompany } from "./actions";

const mocks = vi.hoisted(() => ({
  session: vi.fn<() => Promise<SessionContext | null>>(),
  memberships: vi.fn(),
  user: vi.fn(),
  create: vi.fn(),
  updateLogo: vi.fn(),
  query: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: async () => ({
    users: { getOrganizationMembershipList: mocks.memberships, getUser: mocks.user },
    organizations: { createOrganization: mocks.create, updateOrganizationLogo: mocks.updateLogo },
  }),
}));
vi.mock("@/lib/auth/session", () => ({ getSessionContext: mocks.session }));
vi.mock("@/lib/db/client", () => ({
  getPrisma: () => ({
    $transaction: (callback: (tx: { $queryRaw: typeof mocks.query }) => Promise<unknown>) =>
      callback({ $queryRaw: mocks.query }),
  }),
}));

const newUser = { userId: "user_test", orgId: null, orgRole: null, orgSlug: null };

function form(name: string) {
  const data = new FormData();
  data.set("name", name);
  data.set("businessType", "Fashion");
  data.set("storeCount", "2–5");
  data.set("city", " Mumbai ");
  data.set("consent", "on");
  data.set("userId", "user_untrusted");
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(newUser);
  mocks.memberships.mockResolvedValue({ totalCount: 0, data: [] });
  mocks.user.mockResolvedValue({ primaryEmailAddress: { emailAddress: "owner@example.com" } });
  mocks.create.mockResolvedValue({ id: "org_created" });
  mocks.query.mockResolvedValue([]);
});

describe("company creation", () => {
  it("requires a session", async () => {
    mocks.session.mockResolvedValue(null);
    expect(await createCompany(null, form("Example Store"))).toHaveProperty("error");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects existing memberships without an active company, including invited members", async () => {
    mocks.memberships.mockResolvedValue({
      totalCount: 1,
      data: [{ role: "org:member", organization: { id: "org_existing" } }],
    });
    expect(await createCompany(null, form("A second company"))).toMatchObject({
      error: expect.stringContaining("already belongs"),
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("validates the company name", async () => {
    expect(await createCompany(null, form(" "))).toHaveProperty("error");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("locks creation for the authenticated user and creates a company using that user's ID", async () => {
    expect(await createCompany(null, form("  Example Store  "))).toEqual({
      organizationId: "org_created",
    });
    expect(mocks.query).toHaveBeenCalledWith(expect.anything(), "storescan-company:user_test");
    expect(mocks.query.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.memberships.mock.invocationCallOrder[0],
    );
    expect(mocks.create).toHaveBeenCalledWith({
      name: "Example Store",
      createdBy: "user_test",
      privateMetadata: {
        companyProfile: {
          businessType: "Fashion",
          storeCount: "2–5",
          headOfficeCity: "Mumbai",
          phone: null,
          reportEmail: "owner@example.com",
          termsAcceptedAt: expect.any(String),
        },
      },
    });
  });

  it("requires consent and rejects unsupported logo files before creating a company", async () => {
    const data = form("Example Store");
    data.delete("consent");
    expect(await createCompany(null, data)).toEqual({
      error: "Accept the terms and privacy policy to continue.",
    });
    data.set("consent", "on");
    data.set("logo", new File(["logo"], "logo.txt", { type: "text/plain" }));
    expect(await createCompany(null, data)).toEqual({
      error: "Choose a PNG, JPG or SVG logo.",
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("saves an explicit report email and phone and uploads the logo to the created organization", async () => {
    const data = form("Example Store");
    data.set("reportEmail", "reports@example.com");
    data.set("phone", "98201 44510");
    const logo = new File(["logo"], "logo.png", { type: "image/png" });
    data.set("logo", logo);

    expect(await createCompany(null, data)).toEqual({ organizationId: "org_created" });
    expect(mocks.user).not.toHaveBeenCalled();
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        privateMetadata: {
          companyProfile: expect.objectContaining({
            reportEmail: "reports@example.com",
            phone: "+919820144510",
          }),
        },
      }),
    );
    expect(mocks.updateLogo).toHaveBeenCalledWith("org_created", {
      file: logo,
      uploaderUserId: "user_test",
    });
  });

  it("keeps the created company available when the optional logo upload fails", async () => {
    const data = form("Example Store");
    data.set("logo", new File(["logo"], "logo.png", { type: "image/png" }));
    mocks.updateLogo.mockRejectedValue(new Error("Upload failed"));

    expect(await createCompany(null, data)).toEqual({
      organizationId: "org_created",
      logoUploadFailed: true,
    });
  });
});
