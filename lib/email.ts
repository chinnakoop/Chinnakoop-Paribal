import nodemailer from 'nodemailer'

type EmailPayload = {
  to: string
  borrowerName: string
  equipmentName: string
  assetCode?: string | null
  setName: string
  borrowDate?: string
  dueDate?: string
  returnDate?: string
  notes?: string | null
  type: 'borrow' | 'return' | 'overdue'
}

function getTransporter() {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (!host || !user || !pass) return null
  return nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT ?? '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  })
}

export async function sendBorrowEmail(payload: EmailPayload) {
  const transporter = getTransporter()
  if (!transporter) return

  const isBorrow = payload.type === 'borrow'
  const isReturn = payload.type === 'return'

  const subject = isBorrow
    ? `📦 ยืมครุภัณฑ์: ${payload.equipmentName}`
    : isReturn
    ? `✅ คืนครุภัณฑ์: ${payload.equipmentName}`
    : `⚠️ ครบกำหนดคืน: ${payload.equipmentName}`

  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#f9fafb;border-radius:12px">
      <div style="background:${isBorrow ? '#2563eb' : isReturn ? '#16a34a' : '#dc2626'};color:white;padding:16px 20px;border-radius:10px;margin-bottom:20px">
        <h2 style="margin:0;font-size:18px">${isBorrow ? '📦 แจ้งการยืมครุภัณฑ์' : isReturn ? '✅ แจ้งการคืนครุภัณฑ์' : '⚠️ แจ้งเตือนครบกำหนดคืน'}</h2>
      </div>

      <table style="width:100%;border-collapse:collapse;background:white;border-radius:8px;overflow:hidden">
        <tr style="border-bottom:1px solid #e5e7eb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px;width:40%">ชื่อ-สกุล</td>
          <td style="padding:10px 16px;font-weight:600;font-size:14px">${payload.borrowerName}</td>
        </tr>
        <tr style="border-bottom:1px solid #e5e7eb;background:#f9fafb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">ครุภัณฑ์</td>
          <td style="padding:10px 16px;font-weight:600;font-size:14px">${payload.equipmentName}</td>
        </tr>
        ${payload.assetCode ? `
        <tr style="border-bottom:1px solid #e5e7eb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">รหัสสินทรัพย์</td>
          <td style="padding:10px 16px;font-family:monospace;font-size:14px">${payload.assetCode}</td>
        </tr>` : ''}
        <tr style="border-bottom:1px solid #e5e7eb;background:#f9fafb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">ชุดครุภัณฑ์</td>
          <td style="padding:10px 16px;font-size:14px">${payload.setName}</td>
        </tr>
        ${payload.borrowDate ? `
        <tr style="border-bottom:1px solid #e5e7eb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">วันที่ยืม</td>
          <td style="padding:10px 16px;font-size:14px">${payload.borrowDate}</td>
        </tr>` : ''}
        ${payload.dueDate ? `
        <tr style="border-bottom:1px solid #e5e7eb;background:#f9fafb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">กำหนดคืน</td>
          <td style="padding:10px 16px;font-size:14px;color:#d97706;font-weight:600">${payload.dueDate}</td>
        </tr>` : ''}
        ${payload.returnDate ? `
        <tr style="border-bottom:1px solid #e5e7eb">
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">วันที่คืน</td>
          <td style="padding:10px 16px;font-size:14px;color:#16a34a;font-weight:600">${payload.returnDate}</td>
        </tr>` : ''}
        ${payload.notes ? `
        <tr>
          <td style="padding:10px 16px;color:#6b7280;font-size:14px">หมายเหตุ</td>
          <td style="padding:10px 16px;font-size:14px">${payload.notes}</td>
        </tr>` : ''}
      </table>

      <p style="margin-top:16px;color:#9ca3af;font-size:12px;text-align:center">ระบบยืม-คืนครุภัณฑ์ EGAT</p>
    </div>
  `

  try {
    await transporter.sendMail({
      from: `"ระบบครุภัณฑ์ EGAT" <${process.env.SMTP_USER}>`,
      to: payload.to,
      subject,
      html,
    })
  } catch (e) {
    console.error('Email error:', e)
  }
}
