import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

export async function PUT(req: NextRequest) {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { currentPassword, newPassword } = await req.json()
  if (!newPassword || newPassword.length < 4) {
    return NextResponse.json({ error: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร' }, { status: 400 })
  }

  // ตรวจสอบรหัสปัจจุบัน (เช็ก DB ก่อน ถ้าไม่มีใช้ ENV)
  const stored = await prisma.settings.findUnique({ where: { key: 'admin_password' } })
  const actual = stored?.value ?? process.env.ADMIN_PASSWORD ?? 'admin1234'

  if (currentPassword !== actual) {
    return NextResponse.json({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, { status: 400 })
  }

  await prisma.settings.upsert({
    where: { key: 'admin_password' },
    update: { value: newPassword },
    create: { key: 'admin_password', value: newPassword },
  })

  return NextResponse.json({ ok: true })
}
