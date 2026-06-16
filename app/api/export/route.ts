import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'
import * as XLSX from 'xlsx'

export async function GET(req: NextRequest) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'equipment' // equipment | history
  const setId = searchParams.get('setId')

  const wb = XLSX.utils.book_new()

  if (type === 'equipment') {
    const sets = setId
      ? [await prisma.equipmentSet.findUnique({ where: { id: setId }, include: { equipment: { orderBy: { createdAt: 'asc' } } } })]
      : await prisma.equipmentSet.findMany({ include: { equipment: { orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'asc' } })

    for (const set of sets) {
      if (!set) continue
      const rows = set.equipment.map((eq, i) => ({
        'ลำดับที่': i + 1,
        'รหัสสินทรัพย์': eq.assetCode ?? '',
        'รายละเอียด': eq.name,
        'ยี่ห้อ': eq.brand ?? '',
        'รุ่น': eq.model ?? '',
        'หมายเลขเครื่อง': eq.serialNumber ?? '',
        'สถานะ': eq.status === 'available' ? 'ว่าง' : 'ถูกยืม',
        'วันที่เพิ่ม': new Date(eq.createdAt).toLocaleDateString('th-TH'),
      }))
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = [{ wch: 8 }, { wch: 20 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 10 }, { wch: 14 }]
      XLSX.utils.book_append_sheet(wb, ws, set.name.slice(0, 31))
    }
  } else {
    const where: Record<string, unknown> = {}
    if (setId) where.equipment = { setId }

    const records = await prisma.borrowRecord.findMany({
      where,
      include: { equipment: { include: { set: true } } },
      orderBy: { createdAt: 'desc' },
    })

    const rows = records.map((r, i) => ({
      'ลำดับที่': i + 1,
      'ชุดครุภัณฑ์': r.equipment.set.name,
      'รหัสสินทรัพย์': r.equipment.assetCode ?? '',
      'ครุภัณฑ์': r.equipment.name,
      'รหัสพนักงาน': r.employeeId ?? '',
      'ชื่อผู้ยืม': r.borrowerName,
      'อีเมล': r.borrowerEmail ?? '',
      'เบอร์โทร': r.borrowerPhone ?? '',
      'วันที่ยืม': new Date(r.borrowDate).toLocaleDateString('th-TH'),
      'กำหนดคืน': r.noDueDate ? 'ไม่กำหนด' : r.dueDate ? new Date(r.dueDate).toLocaleDateString('th-TH') : '',
      'วันที่คืน': r.returnDate ? new Date(r.returnDate).toLocaleDateString('th-TH') : '',
      'สถานะ': r.status === 'borrowed' ? 'ยืมอยู่' : 'คืนแล้ว',
      'หมายเหตุ': r.notes ?? '',
    }))

    const ws = XLSX.utils.json_to_sheet(rows)
    ws['!cols'] = [8, 18, 18, 28, 12, 20, 22, 12, 14, 14, 14, 10, 20].map(wch => ({ wch }))
    XLSX.utils.book_append_sheet(wb, ws, 'ประวัติการยืม-คืน')
  }

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  const filename = type === 'equipment' ? 'รายการครุภัณฑ์.xlsx' : 'ประวัติยืม-คืน.xlsx'

  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
    },
  })
}
