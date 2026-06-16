import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const set = await prisma.equipmentSet.findUnique({
    where: { id },
    include: {
      equipment: {
        include: { borrowRecords: { where: { status: 'borrowed' }, take: 1 } },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  if (!set) return NextResponse.json({ error: 'ไม่พบชุดครุภัณฑ์' }, { status: 404 })
  return NextResponse.json(set)
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const { name, description } = await req.json()
  const set = await prisma.equipmentSet.update({ where: { id }, data: { name, description } })
  return NextResponse.json(set)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  await prisma.equipmentSet.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
