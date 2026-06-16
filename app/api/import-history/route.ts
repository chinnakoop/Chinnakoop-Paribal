import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import * as XLSX from 'xlsx'

function parseThaiBEDate(val: unknown): Date | null {
  if (!val) return null
  const s = String(val).trim()
  if (!s || s === 'ไม่กำหนด' || s === '-') return null
  const parts = s.split('/')
  if (parts.length !== 3) return null
  const d = parseInt(parts[0])
  const m = parseInt(parts[1]) - 1
  const yBE = parseInt(parts[2])
  if (isNaN(d) || isNaN(m) || isNaN(yBE)) return null
  return new Date(yBE - 543, m, d)
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File
    if (!file) return NextResponse.json({ error: 'ไม่พบไฟล์' }, { status: 400 })

    const buffer = Buffer.from(await file.arrayBuffer())
    const wb = XLSX.read(buffer, { type: 'buffer' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][]

    const dataRows = rows.slice(1).filter(r => Array.isArray(r) && r[2])
    const results = { success: 0, skipped: 0, errors: [] as string[] }

    // cache: assetCode -> equipmentId (first found), set of all assetCodes imported
    const eqCache = new Map<string, string>()
    const importedAssetCodes = new Set<string>()

    for (const row of dataRows) {
      const r = row as unknown[]
      const assetCode      = String(r[2] ?? '').trim()
      const eqNameFromFile = String(r[3] ?? '').trim()
      const borrowerName   = String(r[5] ?? '').trim()

      if (!assetCode || !borrowerName) { results.skipped++; continue }

      // หาจาก cache ก่อน
      let equipmentId = eqCache.get(assetCode)
      if (!equipmentId) {
        const eq = await prisma.equipment.findFirst({ where: { assetCode } })
        if (!eq) {
          results.errors.push(`ไม่พบรหัสสินทรัพย์ ${assetCode}`)
          results.skipped++
          continue
        }
        equipmentId = eq.id
        eqCache.set(assetCode, eq.id)
        // อัพเดทชื่อถ้าชื่อปัจจุบัน = assetCode
        if (eq.name === assetCode && eqNameFromFile && eqNameFromFile !== assetCode) {
          await prisma.equipment.updateMany({ where: { assetCode }, data: { name: eqNameFromFile } })
        }
      }
      importedAssetCodes.add(assetCode)

      const employeeId    = String(r[4] ?? '').trim() || undefined
      const borrowerEmail = String(r[6] ?? '').trim() || undefined
      const borrowerPhone = String(r[7] ?? '').trim() || undefined
      const borrowDate    = parseThaiBEDate(r[8]) ?? new Date()
      const dueDateRaw    = String(r[9] ?? '').trim()
      const noDueDate     = !dueDateRaw || dueDateRaw === 'ไม่กำหนด' || dueDateRaw === '-'
      const dueDate       = noDueDate ? null : parseThaiBEDate(r[9])
      const returnDate    = parseThaiBEDate(r[10]) ?? null
      const statusRaw     = String(r[11] ?? '').trim()
      const status        = statusRaw === 'คืนแล้ว' ? 'returned' : 'borrowed'
      const notes         = String(r[12] ?? '').trim() || undefined

      await prisma.borrowRecord.create({
        data: { equipmentId, employeeId, borrowerName, borrowerEmail, borrowerPhone, borrowDate, dueDate, noDueDate, returnDate, status, notes },
      })

      results.success++
    }

    // recalculate สถานะ — อัพเดตทุก set ที่มี assetCode นั้น
    for (const assetCode of importedAssetCodes) {
      const equipmentId = eqCache.get(assetCode)!
      const activeBorrow = await prisma.borrowRecord.findFirst({
        where: { equipmentId, status: 'borrowed' },
      })
      const newStatus = activeBorrow ? 'borrowed' : 'available'
      await prisma.equipment.updateMany({
        where: { assetCode },
        data: { status: newStatus },
      })
    }

    return NextResponse.json(results)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาด' }, { status: 500 })
  }
}
