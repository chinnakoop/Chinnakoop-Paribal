import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'
import { sendLineNotify } from '@/lib/notify'
import { sendBorrowEmail } from '@/lib/email'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { notes } = await req.json().catch(() => ({}))

  const record = await prisma.borrowRecord.findUnique({
    where: { id },
    include: { equipment: { include: { set: true } } },
  })
  if (!record) return NextResponse.json({ error: 'ไม่พบรายการ' }, { status: 404 })
  if (record.status === 'returned') return NextResponse.json({ error: 'คืนแล้ว' }, { status: 400 })

  const [updated] = await prisma.$transaction([
    prisma.borrowRecord.update({
      where: { id },
      data: { status: 'returned', returnDate: new Date(), notes: notes ?? record.notes },
    }),
    prisma.equipment.update({ where: { id: record.equipmentId }, data: { status: 'available' } }),
  ])

  await sendLineNotify(
    `\n✅ มีการคืนครุภัณฑ์\nรหัสสินทรัพย์: ${record.equipment.assetCode ?? '-'}\nชื่อ: ${record.equipment.name}\nชุด: ${record.equipment.set.name}\nผู้คืน: ${record.borrowerName}`
  )

  if (record.borrowerEmail) {
    await sendBorrowEmail({
      to: record.borrowerEmail,
      borrowerName: record.borrowerName,
      equipmentName: record.equipment.name,
      assetCode: record.equipment.assetCode,
      setName: record.equipment.set.name,
      borrowDate: new Date(record.borrowDate).toLocaleDateString('th-TH'),
      returnDate: new Date().toLocaleDateString('th-TH'),
      type: 'return',
    })
  }

  return NextResponse.json(updated)
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const record = await prisma.borrowRecord.findUnique({ where: { id } })
  if (!record) return NextResponse.json({ error: 'ไม่พบรายการ' }, { status: 404 })
  await prisma.borrowRecord.delete({ where: { id } })
  const active = await prisma.borrowRecord.findFirst({ where: { equipmentId: record.equipmentId, status: 'borrowed' } })
  await prisma.equipment.update({ where: { id: record.equipmentId }, data: { status: active ? 'borrowed' : 'available' } })
  return NextResponse.json({ ok: true })
}
