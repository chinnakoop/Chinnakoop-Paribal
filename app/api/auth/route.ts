import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  const { password } = await req.json()
  const stored = await prisma.settings.findUnique({ where: { key: 'admin_password' } })
  const correct = stored?.value ?? process.env.ADMIN_PASSWORD ?? 'admin1234'

  if (password === correct) {
    const cookieStore = await cookies()
    cookieStore.set('admin_auth', 'true', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 8,
      path: '/',
    })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'รหัสผ่านไม่ถูกต้อง' }, { status: 401 })
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete('admin_auth')
  return NextResponse.json({ ok: true })
}
