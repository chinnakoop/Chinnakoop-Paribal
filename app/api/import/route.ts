import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'
import * as XLSX from 'xlsx'

// Column index mapping จาก header row ของ Excel นี้
// ลำดับที่ | รหัสครุภัณฑ์/พัสดุ | รหัสสินทรัพย์/เครื่องมือเครื่องใช้ | รายละเอียด | ยี่ห้อ | รุ่น | หมายเลขเครื่อง | ...
const HEADER_MARKER = 'รหัสสินทรัพย์/เครื่องมือเครื่องใช้'

// Fallback สำหรับ Excel ทั่วไปที่ใช้ header row เดียว
const ASSET_CODE_KEYS = ['รหัสสินทรัพย์/เครื่องมือเครื่องใช้', 'รหัสสินทรัพย์', 'รหัส', 'assetCode', 'asset_code', 'code']
const NAME_KEYS = ['รายละเอียด', 'ชื่อครุภัณฑ์', 'ชื่อ', 'name', 'Name']
const BRAND_KEYS = ['ยี่ห้อ', 'brand', 'Brand']
const MODEL_KEYS = ['รุ่น', 'model', 'Model']
const SERIAL_KEYS = ['หมายเลขเครื่อง', 'หมายเลขครุภัณฑ์', 'serial', 'Serial', 'serialNumber', 'serial_number']

function pickByKey(row: Record<string, string>, keys: string[]): string {
  for (const k of keys) {
    if (row[k] !== undefined && String(row[k]).trim() !== '') return String(row[k]).trim()
  }
  return ''
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File
  const setId = formData.get('setId') as string

  if (!file || !setId) return NextResponse.json({ error: 'ต้องระบุไฟล์และชุดครุภัณฑ์' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const wb = XLSX.read(buffer, { type: 'buffer' })
  const ws = wb.Sheets[wb.SheetNames[0]]

  // อ่านแบบ raw array เพื่อรับมือ Excel ที่มีหัวซ้ำหลายหน้า
  const rawRows: unknown[][] = XLSX.utils.sheet_to_json(ws, { defval: '', header: 1 })

  // หาว่าแต่ละ column index ตรงกับ field ไหน โดยดูจาก header row แรกที่เจอ
  let colAsset = -1, colName = -1, colBrand = -1, colModel = -1, colSerial = -1

  const dataRows: { assetCode: string; name: string; brand: string; model: string; serialNumber: string }[] = []

  for (const rawRow of rawRows) {
    const row = rawRow.map(c => String(c ?? '').trim())

    // ถ้าแถวนี้คือ header row → อัปเดต column index
    if (row.includes(HEADER_MARKER)) {
      colAsset  = row.indexOf(HEADER_MARKER)
      colName   = row.indexOf('รายละเอียด')
      colBrand  = row.indexOf('ยี่ห้อ')
      colModel  = row.indexOf('รุ่น')
      colSerial = row.indexOf('หมายเลขเครื่อง')
      continue
    }

    // ถ้า column map ยังไม่พบ ข้ามไป
    if (colAsset === -1 && colName === -1) continue

    // แถวข้อมูลจริงต้องมีค่าใน column ที่สำคัญ
    const assetCode  = colAsset  >= 0 ? row[colAsset]  ?? '' : ''
    const name       = colName   >= 0 ? row[colName]   ?? '' : ''
    const brand      = colBrand  >= 0 ? row[colBrand]  ?? '' : ''
    const model      = colModel  >= 0 ? row[colModel]  ?? '' : ''
    const serialNumber = colSerial >= 0 ? row[colSerial] ?? '' : ''

    if (!assetCode && !name) continue
    // กรองแถว header ที่ซ้ำออก
    if (assetCode === HEADER_MARKER || name === 'รายละเอียด') continue

    dataRows.push({ assetCode, name, brand, model, serialNumber })
  }

  // ถ้าไม่เจอข้อมูลจาก raw mode → ลอง fallback เป็น object mode (Excel ทั่วไป)
  if (dataRows.length === 0) {
    const objRows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' })
    for (const row of objRows) {
      const assetCode    = pickByKey(row, ASSET_CODE_KEYS)
      const name         = pickByKey(row, NAME_KEYS)
      const brand        = pickByKey(row, BRAND_KEYS)
      const model        = pickByKey(row, MODEL_KEYS)
      const serialNumber = pickByKey(row, SERIAL_KEYS)
      if (!assetCode && !name) continue
      dataRows.push({ assetCode, name, brand, model, serialNumber })
    }
  }

  if (dataRows.length === 0) {
    return NextResponse.json({ error: 'ไม่พบข้อมูลในไฟล์ กรุณาตรวจสอบรูปแบบ Excel' }, { status: 400 })
  }

  let created = 0
  for (const d of dataRows) {
    await prisma.equipment.create({
      data: {
        setId,
        name: d.name || d.assetCode,
        assetCode: d.assetCode || undefined,
        brand: d.brand || undefined,
        model: d.model || undefined,
        serialNumber: d.serialNumber || undefined,
      },
    })
    created++
  }

  return NextResponse.json({ created, skipped: 0 })
}
