import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendLineNotify } from '@/lib/notify'
import { sendBorrowEmail } from '@/lib/email'

export async function GET(req: NextRequest) {
  const secret = req.headers.get('x-cron-secret') ?? new URL(req.url).searchParams.get('secret')
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const overdueRecords = await prisma.borrowRecord.findMany({
    where: {
      status: 'borrowed',
      noDueDate: false,
      dueDate: { lt: today },
    },
    include: { equipment: { include: { set: true } } },
  })

  if (overdueRecords.length === 0) {
    return NextResponse.json({ notified: 0, message: 'ไม่มีรายการเกินกำหนด' })
  }

  // LINE Notify — ส่งสรุปทีเดียว
  const lines = overdueRecords.map(r =>
    `• ${r.equipment.name} (${r.equipment.assetCode ?? '-'}) — ${r.borrowerName} กำหนดคืน ${new Date(r.dueDate!).toLocaleDateString('th-TH')}`
  )
  await sendLineNotify(`\n⚠️ ครุภัณฑ์เกินกำหนดคืน ${overdueRecords.length} รายการ\n${lines.join('\n')}`)

  // Email — ส่งให้ผู้ยืมแต่ละคน
  for (const r of overdueRecords) {
    if (!r.borrowerEmail) continue
    await sendBorrowEmail({
      to: r.borrowerEmail,
      borrowerName: r.borrowerName,
      equipmentName: r.equipment.name,
      assetCode: r.equipment.assetCode,
      setName: r.equipment.set.name,
      borrowDate: new Date(r.borrowDate).toLocaleDateString('th-TH'),
      dueDate: new Date(r.dueDate!).toLocaleDateString('th-TH'),
      type: 'overdue',
    })
  }

  return NextResponse.json({ notified: overdueRecords.length })
}
