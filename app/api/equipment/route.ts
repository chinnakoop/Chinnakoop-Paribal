import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const setId = searchParams.get('setId')
  const q = searchParams.get('q')

  const where: Record<string, unknown> = {}
  if (setId) where.setId = setId
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { assetCode: { contains: q } },
      { serialNumber: { contains: q } },
    ]
  }

  const equipment = await prisma.equipment.findMany({
    where,
    include: {
      set: true,
      borrowRecords: { where: { status: 'borrowed' }, take: 1, orderBy: { createdAt: 'desc' } },
    },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json(equipment)
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { setId, name, assetCode, brand, model, serialNumber, description } = await req.json()
  if (!setId || !name) return NextResponse.json({ error: 'ต้องระบุชุดและชื่อครุภัณฑ์' }, { status: 400 })
  const eq = await prisma.equipment.create({
    data: { setId, name, assetCode, brand, model, serialNumber, description },
  })
  return NextResponse.json(eq)
}
