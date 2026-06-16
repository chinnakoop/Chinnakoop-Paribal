import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendLineNotify } from '@/lib/notify'
import { sendBorrowEmail } from '@/lib/email'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const equipmentId = searchParams.get('equipmentId')
  const setId = searchParams.get('setId')
  const status = searchParams.get('status')

  const where: Record<string, unknown> = {}
  if (equipmentId) where.equipmentId = equipmentId
  if (setId) where.equipment = { setId }
  if (status) where.status = status

  const records = await prisma.borrowRecord.findMany({
    where,
    include: { equipment: { include: { set: true } } },
    orderBy: { updatedAt: 'desc' },
  })
  return NextResponse.json(records)
}

export async function POST(req: NextRequest) {
  const { equipmentId, employeeId, borrowerName, borrowerEmail, borrowerPhone, dueDate, noDueDate, notes } = await req.json()

  if (!equipmentId || !borrowerName) {
    return NextResponse.json({ error: 'ข้อมูลไม่ครบถ้วน กรุณากรอกชื่อผู้ยืม' }, { status: 400 })
  }
  if (!noDueDate && !dueDate) {
    return NextResponse.json({ error: 'กรุณาระบุวันกำหนดคืน หรือเลือก "ไม่กำหนดวันคืน"' }, { status: 400 })
  }

  const eq = await prisma.equipment.findUnique({
    where: { id: equipmentId },
    include: { set: true },
  })
  if (!eq) return NextResponse.json({ error: 'ไม่พบครุภัณฑ์' }, { status: 404 })
  if (eq.status === 'borrowed') return NextResponse.json({ error: 'ครุภัณฑ์นี้ถูกยืมไปแล้ว' }, { status: 400 })

  const [record] = await prisma.$transaction([
    prisma.borrowRecord.create({
      data: {
        equipmentId,
        employeeId,
        borrowerName,
        borrowerEmail,
        borrowerPhone,
        dueDate: noDueDate ? null : new Date(dueDate),
        noDueDate: !!noDueDate,
        notes,
      },
    }),
    prisma.equipment.update({ where: { id: equipmentId }, data: { status: 'borrowed' } }),
  ])

  const dueDateStr = noDueDate ? 'ไม่กำหนด' : new Date(dueDate).toLocaleDateString('th-TH')
  const msg = `\n📦 มีการยืมครุภัณฑ์\nรหัสสินทรัพย์: ${eq.assetCode ?? '-'}\nชื่อ: ${eq.name}\nชุด: ${eq.set.name}\nผู้ยืม: ${borrowerName}${employeeId ? ` (${employeeId})` : ''}${borrowerPhone ? `\nโทร: ${borrowerPhone}` : ''}\nกำหนดคืน: ${dueDateStr}`

  await sendLineNotify(msg)

  if (borrowerEmail) {
    await sendBorrowEmail({
      to: borrowerEmail,
      borrowerName,
      equipmentName: eq.name,
      assetCode: eq.assetCode,
      setName: eq.set.name,
      borrowDate: new Date().toLocaleDateString('th-TH'),
      dueDate: dueDateStr,
      notes,
      type: 'borrow',
    })
  }

  return NextResponse.json(record)
}
