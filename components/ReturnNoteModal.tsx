'use client'
import { useState } from 'react'

type Props = {
  recordId: string
  equipmentName: string
  borrowerName: string
  onClose: () => void
  onDone: () => void
}

export default function ReturnNoteModal({ recordId, equipmentName, borrowerName, onClose, onDone }: Props) {
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleReturn() {
    setSubmitting(true); setError('')
    const res = await fetch(`/api/borrow/${recordId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    })
    if (res.ok) onDone()
    else { const d = await res.json(); setError(d.error ?? 'เกิดข้อผิดพลาด') }
    setSubmitting(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-gray-800">📥 บันทึกการคืน</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-4 space-y-4">
          <div className="bg-green-50 rounded-xl p-3 text-sm text-gray-700 space-y-1">
            <p>📦 <span className="font-medium">{equipmentName}</span></p>
            <p>👤 ผู้คืน: {borrowerName}</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">หมายเหตุการคืน (สภาพครุภัณฑ์ ฯลฯ)</label>
            <textarea
              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="เช่น สภาพสมบูรณ์, มีรอยขีดข่วนเล็กน้อย ฯลฯ"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">ยกเลิก</button>
            <button onClick={handleReturn} disabled={submitting} className="flex-1 py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50 transition">
              {submitting ? 'กำลังบันทึก...' : '✅ ยืนยันคืน'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
