import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const eq = await prisma.equipment.findUnique({
    where: { id },
    include: {
      set: true,
      borrowRecords: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  })
  if (!eq) return NextResponse.json({ error: 'ไม่พบครุภัณฑ์' }, { status: 404 })
  return NextResponse.json(eq)
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const { name, assetCode, brand, model, serialNumber, description } = await req.json()
  const eq = await prisma.equipment.update({
    where: { id },
    data: { name, assetCode, brand, model, serialNumber, description },
  })
  return NextResponse.json(eq)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  await prisma.equipment.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
