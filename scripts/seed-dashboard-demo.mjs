import { randomBytes } from "node:crypto";
import { createClerkClient } from "@clerk/backend";
import { Client } from "pg";

const demoSlug = "storescan-dashboard-demo";
const demoName = "StoreScan Dashboard Demo";
const locations = [
  ["Ghansoli Outlet", "Navi Mumbai", 1284],
  ["Ghatkopar East", "Central Mumbai", 962],
  ["Powai Galleria", "Central Mumbai", 871],
  ["Mira Road West", "Thane", 640],
  ["Bhayandar Maxus Mall", "Thane", 598],
  ["Bandra Linking Road", "Western Suburbs", 542],
  ["Andheri Lokhandwala", "Western Suburbs", 510],
  ["Thane Viviana Mall", "Thane", 488],
  ["Malad Inorbit", "Western Suburbs", 485],
  ["Borivali West", "Western Suburbs", 468],
  ["Lower Parel High Street", "South Mumbai", 455],
  ["Kurla Phoenix Marketcity", "Central Mumbai", 452],
  ["Kandivali Growel’s 101", "Western Suburbs", 442],
  ["Vashi Sector 17", "Navi Mumbai", 436],
  ["Juhu Tara Road", "Western Suburbs", 422],
  ["Mulund Nirmal Lifestyle", "Central Mumbai", 412],
  ["Santacruz West", "Western Suburbs", 400],
  ["Dadar West TT Circle", "South Mumbai", 388],
  ["Chembur Diamond Garden", "Navi Mumbai", 380],
  ["Kalyan West Metro", "Thane", 374],
  ["Panvel Orion Mall", "Navi Mumbai", 360],
  ["Goregaon Oberoi Mall", "Western Suburbs", 342],
  ["Fort Kala Ghoda", "South Mumbai", 332],
  ["Colaba Causeway", "South Mumbai", 315],
];

const channels = [
  ["INSTAGRAM", 0.34],
  ["GOOGLE_REVIEW", 0.28],
  ["FACEBOOK", 0.22],
  ["WEBSITE", 0.16],
];

async function findOrganization(clerk) {
  const organizations = await clerk.organizations.getOrganizationList({
    query: demoName,
    limit: 100,
  });
  return (
    organizations.data.find(
      (organization) => organization.privateMetadata.storescanDashboardDemo === true,
    ) ?? null
  );
}

async function seed(client, organization) {
  const stores = locations.map(([name, city]) => ({ name, city }));
  const codes = locations.flatMap(([name, , monthly]) =>
    channels.map(([channel, weight], offset) => ({
      name,
      channel,
      daily: (monthly * weight * (0.88 + ((monthly + offset) % 7) * 0.04)) / 30,
      slug: `s_${randomBytes(9).toString("base64url")}`,
      destination: `https://example.com/demo/${channel.toLowerCase().replaceAll("_", "-")}`,
    })),
  );
  const { rowCount } = await client.query(
    `WITH company AS (
      INSERT INTO "Company" (id,"clerkOrgId",name,"updatedAt")
      VALUES (gen_random_uuid()::text,$1,$2,now())
      ON CONFLICT ("clerkOrgId") DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    ), stores AS (
      INSERT INTO "Store" (id,"companyId",name,city,"updatedAt")
      SELECT gen_random_uuid()::text, company.id, fixture.name, fixture.city, now()
      FROM company CROSS JOIN jsonb_to_recordset($3::jsonb) AS fixture(name text,city text)
      ON CONFLICT ("companyId",name) DO UPDATE SET name = EXCLUDED.name
      RETURNING id,name,"companyId"
    ), qr_input AS (
      SELECT store.id AS "storeId", store."companyId", codes.channel, codes.slug, codes.destination, codes.daily
      FROM stores store
      JOIN jsonb_to_recordset($4::jsonb) AS codes(name text,channel "Channel",slug text,destination text,daily double precision)
      ON codes.name = store.name
    ), qr_codes AS (
      INSERT INTO "QRCode" (id,"companyId","storeId",channel,slug,"destinationUrl","updatedAt")
      SELECT gen_random_uuid()::text,"companyId","storeId",channel,slug,destination,now()
      FROM qr_input
      ON CONFLICT ("storeId",channel) DO UPDATE SET "storeId" = EXCLUDED."storeId"
      RETURNING id,"companyId","storeId",channel
    ), fixture_codes AS (
      SELECT qr.id AS "qrCodeId", qr."companyId", qr."storeId", qr.channel, source.daily
      FROM qr_codes qr JOIN qr_input source ON source."storeId"=qr."storeId" AND source.channel=qr.channel
    ), times AS (
        SELECT code.*, days.ago, hit.n,
               timezone('Asia/Kolkata',now())::date - days.ago AS day,
               CASE WHEN hit.n % 15 = 0 THEN 'TABLET'
                    WHEN hit.n % 11 = 0 THEN 'DESKTOP' ELSE 'MOBILE' END::"DeviceType" AS device,
               hit.n % 17 = 0 AS bot,
               make_time(
                 CASE WHEN hit.n % 7 < 4 THEN 17 + (hit.n + days.ago) % 5
                      ELSE 9 + (hit.n + days.ago * 3) % 8 END,
                 (hit.n * 19 + days.ago * 11) % 60, 0
               ) AS local_time
        FROM fixture_codes code
        CROSS JOIN generate_series(0, 59) AS days(ago)
        CROSS JOIN LATERAL generate_series(1, greatest(1, round(daily *
          (CASE WHEN days.ago < 30 THEN 1 ELSE 0.86 END) *
          (1.23 - (days.ago % 30) * 0.017 + 0.15 * sin(days.ago * 0.74) +
           0.14 * sin(days.ago * 1.92 + daily)))::int)) AS hit(n)
      ), candidates AS (
        SELECT *, (day + local_time) AT TIME ZONE 'Asia/Kolkata' AS instant,
               'storescan-dashboard-demo:' || "qrCodeId" || ':' || day || ':' || n AS event_key
        FROM times
      ), inserted AS (
        INSERT INTO "Scan" (id,"companyId","storeId","qrCodeId",channel,"scannedAt","deviceType",os,"isBot","ingestionKey")
        SELECT md5(event_key), "companyId", "storeId", "qrCodeId", channel,
               instant AT TIME ZONE 'UTC', device,
               CASE WHEN device = 'MOBILE' AND n % 2 = 0 THEN 'iOS'
                    WHEN device = 'MOBILE' THEN 'Android' ELSE NULL END,
               bot, event_key
        FROM candidates WHERE instant <= now()
        ON CONFLICT ("ingestionKey") DO NOTHING
        RETURNING "companyId", "qrCodeId", "scannedAt", "deviceType", "isBot"
      ), rollups AS (
        SELECT "qrCodeId","deviceType","isBot","companyId",
               (("scannedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Kolkata')::date AS day,
               COUNT(*)::int AS raw, COUNT(*) FILTER (WHERE NOT "isBot")::int AS human
        FROM inserted GROUP BY 1, 2, 3, 4, 5
      )
      INSERT INTO "ScanDaily" (id,"companyId","qrCodeId",date,"deviceType","isBot","rawHits","humanScans")
      SELECT md5("qrCodeId" || day || "deviceType"::text || "isBot"::text), "companyId",
             "qrCodeId", day, "deviceType", "isBot", raw, human FROM rollups
      ON CONFLICT ("qrCodeId",date,"deviceType","isBot") DO UPDATE
      SET "rawHits" = "ScanDaily"."rawHits" + EXCLUDED."rawHits",
          "humanScans" = "ScanDaily"."humanScans" + EXCLUDED."humanScans"`,
    [organization.id, demoName, JSON.stringify(stores), JSON.stringify(codes)],
  );

  const {
    rows: [totals],
  } = await client.query(
    `WITH demo_company AS (SELECT id FROM "Company" WHERE "clerkOrgId" = $1)
     SELECT (SELECT count(*)::int FROM "Store" WHERE "companyId"=(SELECT id FROM demo_company)) AS stores,
            (SELECT count(*)::int FROM "QRCode" WHERE "companyId"=(SELECT id FROM demo_company)) AS qr_codes,
            (SELECT count(*)::int FROM "Scan" WHERE "companyId"=(SELECT id FROM demo_company) AND "ingestionKey" LIKE $2) AS sample_scans`,
    [organization.id, `${demoSlug}:%`],
  );
  console.log(demoName, { ...totals, updatedDailyRows: rowCount });
}

async function main() {
  if (process.env.ALLOW_DEMO_SEED !== "1")
    throw new Error("Set ALLOW_DEMO_SEED=1 to seed the demo organization.");
  const secretKey = process.env.CLERK_SECRET_KEY;
  const connectionString = process.env.DATABASE_URL;
  if (
    !secretKey?.startsWith("sk_test_") ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_")
  ) {
    throw new Error("A Clerk test instance is required.");
  }
  if (!connectionString || !new URL(connectionString).hostname.endsWith(".neon.tech")) {
    throw new Error("A Neon database URL is required.");
  }

  const client = new Client({ connectionString, connectionTimeoutMillis: 18000 });
  const clerk = createClerkClient({ secretKey });
  let connected = false;
  try {
    let organization = await findOrganization(clerk);
    if (organization && organization.name !== demoName)
      throw new Error("The demo organization has an unexpected name.");

    const owner = process.env.DASHBOARD_DEMO_OWNER?.trim();
    let userId;
    if (owner) {
      if (owner.startsWith("user_")) {
        userId = (await clerk.users.getUser(owner)).id;
      } else {
        const users = await clerk.users.getUserList({ emailAddress: [owner], limit: 2 });
        if (users.totalCount !== 1)
          throw new Error("The demo owner email must match one Clerk test account.");
        userId = users.data[0].id;
      }
    } else if (!organization) {
      const users = await clerk.users.getUserList({ limit: 2 });
      if (users.totalCount === 1) userId = users.data[0].id;
    }

    if (!organization) {
      organization = await clerk.organizations.createOrganization({
        name: demoName,
        privateMetadata: { storescanDashboardDemo: true },
      });
    }
    if (userId) {
      const memberships = await clerk.organizations.getOrganizationMembershipList({
        organizationId: organization.id,
        userId: [userId],
        limit: 1,
      });
      if (!memberships.data.length) {
        await clerk.organizations.createOrganizationMembership({
          organizationId: organization.id,
          userId,
          role: "org:admin",
        });
      }
    }

    console.log("Clerk demo organization is ready.", { accountSelected: Boolean(userId) });
    await client.connect();
    connected = true;
    await seed(client, organization);
    if (!userId)
      console.log("Set DASHBOARD_DEMO_OWNER to a specific Clerk account to grant access.");
  } finally {
    if (connected) await client.end();
  }
}

main().catch((error) => {
  if (error.clerkError || error.errors || error.code) {
    const code = error.errors?.[0]?.code ?? error.code ?? error.status;
    const details = error.errors?.[0]?.longMessage ?? error.errors?.[0]?.message;
    const reason = details
      ?.replace(/\b(?:user|org)_[A-Za-z0-9]+\b/g, "[id]")
      .replace(/[\w.+-]+@[\w.-]+/g, "[email]");
    console.error("Demo setup failed.", { code, status: error.status, reason });
  } else {
    const message = error.message?.replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[database URL]");
    console.error(message);
  }
  process.exitCode = 1;
});
