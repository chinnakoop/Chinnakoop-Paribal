import { NextRequest, NextResponse } from 'next/server'
import QRCode from 'qrcode'
import os from 'os'

function getLocalIP(): string {
  const nets = os.networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]!) {
      if (net.family === 'IPv4' && !net.internal) return net.address
    }
  }
  return 'localhost'
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // ถ้า env กำหนด base URL ไว้ให้ใช้ตามนั้น ไม่งั้น auto-detect LAN IP
  const envBase = process.env.NEXT_PUBLIC_BASE_URL
  const base = (envBase && !envBase.includes('localhost'))
    ? envBase
    : `${req.nextUrl.protocol}//${getLocalIP()}:${req.nextUrl.port || 3000}`
  const url = `${base}/borrow/${id}`
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1 })
  return new NextResponse(svg, { headers: { 'Content-Type': 'image/svg+xml' } })
}
