import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

function isAdmin() {
  // We'll check in each handler
  return true
}

export async function GET() {
  const sets = await prisma.equipmentSet.findMany({
    include: {
      _count: { select: { equipment: true } },
    },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json(sets)
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { name, description } = await req.json()
  if (!name) return NextResponse.json({ error: 'ต้องระบุชื่อชุด' }, { status: 400 })
  const set = await prisma.equipmentSet.create({ data: { name, description } })
  return NextResponse.json(set)
}
