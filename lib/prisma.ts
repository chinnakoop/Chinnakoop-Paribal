import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import path from 'path'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrisma() {
  const rawUrl = process.env.DATABASE_URL ?? 'file:./prisma/dev.db'
  // Resolve relative paths to absolute so SQLite can find the file
  const url = rawUrl.startsWith('file:./') || rawUrl.startsWith('file:../')
    ? `file:${path.resolve(process.cwd(), rawUrl.slice(5))}`
    : rawUrl
  const adapter = new PrismaBetterSqlite3({ url })
  return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma ?? createPrisma()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
