// EXAMPLE ONLY — not runnable until packages installed and client generated.
// Prisma 7 with node-postgres adapter, using pooled Neon URL.
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
export const prisma = new PrismaClient({ adapter })
// Implement appropriate serverless singleton/reuse in actual app; do not instantiate per request.
