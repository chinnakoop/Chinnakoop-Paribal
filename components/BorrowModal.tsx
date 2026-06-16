'use client'
import { useState } from 'react'
import ThaiDateInput from './ThaiDateInput'

type Equipment = {
  id: string; name: string; assetCode?: string; brand?: string; model?: string
  serialNumber?: string; set: { name: string }
}

type Props = {
  equipment: Equipment
  onClose: () => void
  onSuccess: () => void
}

export default function BorrowModal({ equipment, onClose, onSuccess }: Props) {
  const [employeeId, setEmployeeId] = useState('')
  const [borrowerName, setBorrowerName] = useState('')
  const [borrowerEmail, setBorrowerEmail] = useState('')
  const [borrowerPhone, setBorrowerPhone] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [noDueDate, setNoDueDate] = useState(false)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!borrowerName.trim()) { setError('กรุณากรอกชื่อ-นามสกุล'); return }
    if (!noDueDate && !dueDate) { setError('กรุณาระบุวันกำหนดคืน หรือเลือก "ไม่กำหนดวันคืน"'); return }
    if (!noDueDate && dueDate && new Date(dueDate) < new Date(new Date().toDateString())) { setError('วันกำหนดคืนต้องไม่เป็นวันในอดีต'); return }
    setSubmitting(true); setError('')
    const res = await fetch('/api/borrow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipmentId: equipment.id, employeeId, borrowerName, borrowerEmail, borrowerPhone, dueDate: noDueDate ? null : dueDate, noDueDate, notes }),
    })
    const data = await res.json()
    if (res.ok) { onSuccess() }
    else { setError(data.error ?? 'เกิดข้อผิดพลาด') }
    setSubmitting(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md my-4">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-800">📤 ลงทะเบียนยืมครุภัณฑ์</h3>
            <p className="text-xs text-gray-500 mt-0.5">{equipment.assetCode && `${equipment.assetCode} · `}{equipment.name} · {equipment.set.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none ml-2">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">รหัสพนักงาน</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="รหัสพนักงาน"
                value={employeeId}
                onChange={e => setEmployeeId(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">ชื่อ-นามสกุล <span className="text-red-500">*</span></label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ชื่อ-นามสกุล"
                value={borrowerName}
                onChange={e => setBorrowerName(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">อีเมล (สำหรับแจ้งเตือน)</label>
            <input
              type="email"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="email@example.com"
              value={borrowerEmail}
              onChange={e => setBorrowerEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">เบอร์โทรศัพท์</label>
            <input
              type="tel"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0812345678"
              value={borrowerPhone}
              onChange={e => setBorrowerPhone(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">กำหนดวันคืน (พ.ศ.)</label>
            <ThaiDateInput value={dueDate} onChange={setDueDate} disabled={noDueDate} />
            <label className="flex items-center gap-2 mt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={noDueDate}
                onChange={e => { setNoDueDate(e.target.checked); if (e.target.checked) setDueDate('') }}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm text-gray-600">ไม่กำหนดวันคืน (ยืมระยะยาว)</span>
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">หมายเหตุ</label>
            <textarea
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="หมายเหตุเพิ่มเติม"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">
              ยกเลิก
            </button>
            <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
              {submitting ? 'กำลังบันทึก...' : '✅ ยืนยันการยืม'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
