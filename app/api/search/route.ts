import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams.get('q')?.trim()
  if (!q || q.length < 1) return NextResponse.json([])

  const results = await prisma.equipment.findMany({
    where: {
      OR: [
        { name: { contains: q } },
        { assetCode: { contains: q } },
        { brand: { contains: q } },
        { model: { contains: q } },
        { serialNumber: { contains: q } },
      ],
    },
    include: {
      set: true,
      borrowRecords: { where: { status: 'borrowed' }, take: 1, orderBy: { createdAt: 'desc' } },
    },
    take: 30,
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json(results)
}
