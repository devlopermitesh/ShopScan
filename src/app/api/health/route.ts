import { connection } from "next/server";
import { getConfigSummary } from "@/lib/config/env";

// With Cache Components enabled, `connection()` opts this read into dynamic
// rendering so the summary reflects runtime configuration, not build-time env.
export async function GET() {
  await connection();

  return Response.json(
    {
      status: "ok",
      timestamp: new Date().toISOString(),
      config: getConfigSummary(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
