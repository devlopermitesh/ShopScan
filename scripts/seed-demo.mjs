import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Client } from "pg";

const DEMO_ORG = "demo-seed-org-do-not-use";
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const CHANNELS = ["INSTAGRAM", "FACEBOOK", "GOOGLE_REVIEW", "WEBSITE"];
const STORES = ["DEMO Ghansoli", "DEMO Ghatkopar", "DEMO Powai"];

function envValue(name) {
  const file = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
      if (match?.[1] === name && process.env[name] === undefined) {
        return match[2].trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  return process.env[name];
}

function istDateDaysAgo(days) {
  const today = new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
  return new Date(new Date(`${today}T00:00:00.000Z`).getTime() - days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

function dateOnly(iso) {
  return new Date(`${iso}T00:00:00.000Z`);
}

function istHourToUtc(iso, hour) {
  return new Date(dateOnly(iso).getTime() + hour * 60 * 60 * 1000 - IST_OFFSET_MS);
}

async function main() {
  if (process.env.ALLOW_DEMO_SEED !== "1") {
    throw new Error("Refusing to seed: set ALLOW_DEMO_SEED=1 explicitly");
  }

  const connectionString = envValue("DATABASE_URL");
  if (!connectionString) throw new Error("DATABASE_URL is not configured");

  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  await client.connect();

  try {
    const existing = await client.query('SELECT id FROM "Company" WHERE "clerkOrgId" = $1', [
      DEMO_ORG,
    ]);
    const companyIds = existing.rows.map((row) => row.id);
    if (companyIds.length > 0) {
      await client.query('DELETE FROM "ScanDaily" WHERE "companyId" = ANY($1::text[])', [
        companyIds,
      ]);
      await client.query('DELETE FROM "Scan" WHERE "companyId" = ANY($1::text[])', [companyIds]);
      await client.query('DELETE FROM "QRCode" WHERE "companyId" = ANY($1::text[])', [companyIds]);
      await client.query('DELETE FROM "Store" WHERE "companyId" = ANY($1::text[])', [companyIds]);
      await client.query('DELETE FROM "Company" WHERE id = ANY($1::text[])', [companyIds]);
      console.log(`Removed previous DEMO seed rows for ${DEMO_ORG}`);
    }

    const companyId = randomUUID();
    await client.query(
      'INSERT INTO "Company" ("id","clerkOrgId","name","updatedAt") VALUES ($1,$2,$3,now())',
      [companyId, DEMO_ORG, "DEMO Analytics Seed (not real customer data)"],
    );

    const qrIds = [];
    for (let storeIndex = 0; storeIndex < STORES.length; storeIndex += 1) {
      const storeId = randomUUID();
      await client.query(
        'INSERT INTO "Store" ("id","companyId","name","updatedAt") VALUES ($1,$2,$3,now())',
        [storeId, companyId, STORES[storeIndex]],
      );

      for (let channelIndex = 0; channelIndex < CHANNELS.length; channelIndex += 1) {
        const qrId = randomUUID();
        const slug = `s_demo${String(storeIndex).padStart(3, "0")}${String(channelIndex).padStart(3, "0")}000`;
        await client.query(
          'INSERT INTO "QRCode" ("id","companyId","storeId","channel","slug","destinationUrl","status","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,now())',
          [
            qrId,
            companyId,
            storeId,
            CHANNELS[channelIndex],
            slug,
            `https://example.com/demo/${CHANNELS[channelIndex].toLowerCase().replace("_", "-")}`,
            "ACTIVE",
          ],
        );
        qrIds.push({ qrId, storeId, channelIndex });
      }
    }

    let dailyRows = 0;
    for (let day = 29; day >= 0; day -= 1) {
      const date = dateOnly(istDateDaysAgo(day));
      const dayIndex = 29 - day;
      for (const [index, entry] of qrIds.entries()) {
        const storeIndex = Math.floor(index / CHANNELS.length);
        const humanScans = ((dayIndex + storeIndex * 3 + entry.channelIndex * 2) % 7) + 1;
        const rawHits = humanScans + ((dayIndex + entry.channelIndex) % 5 === 0 ? 2 : 0);
        const deviceType = entry.channelIndex % 2 === 0 ? "MOBILE" : "DESKTOP";

        await client.query(
          'INSERT INTO "ScanDaily" ("id","companyId","qrCodeId","date","deviceType","isBot","rawHits","humanScans") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
          [randomUUID(), companyId, entry.qrId, date, deviceType, false, rawHits, humanScans],
        );
        dailyRows += 1;

        if (rawHits > humanScans) {
          await client.query(
            'INSERT INTO "ScanDaily" ("id","companyId","qrCodeId","date","deviceType","isBot","rawHits","humanScans") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
            [randomUUID(), companyId, entry.qrId, date, "OTHER", true, rawHits - humanScans, 0],
          );
          dailyRows += 1;
        }
      }
    }

    let scanRows = 0;
    for (const entry of qrIds) {
      for (const hour of [9, 13, 19]) {
        const scannedAt = istHourToUtc(istDateDaysAgo(0), hour);
        await client.query(
          'INSERT INTO "Scan" ("id","companyId","storeId","qrCodeId","channel","scannedAt","deviceType","isBot") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
          [
            randomUUID(),
            companyId,
            entry.storeId,
            entry.qrId,
            CHANNELS[entry.channelIndex],
            scannedAt,
            "MOBILE",
            false,
          ],
        );
        scanRows += 1;
      }
    }

    console.log(
      `Seeded DEMO data: ${STORES.length} stores, ${qrIds.length} QR codes, ${dailyRows} daily rows, ${scanRows} raw scans.`,
    );
    console.log("These numbers are deterministic fixtures, not customer facts.");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(`DEMO seed failed: ${error.message}`);
  process.exit(1);
});
