import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const connectionString = process.env.DATABASE_URL;

// 1. Create a Connection Pool
const pool = new Pool({ connectionString });

// 2. Create the Adapter
const adapter = new PrismaPg(pool);

// 3. Initialize Prisma
export const prisma = new PrismaClient({ adapter });

// Optional: Log to verify connection
console.log(`Connected to database: ${connectionString}`);