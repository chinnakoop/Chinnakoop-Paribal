'use client'
import { useState } from 'react'

type BorrowRecord = { id: string }
type Equipment = { id: string; name: string; assetCode?: string; borrowRecords: BorrowRecord[] }

type Props = {
  items: Equipment[]
  onClose: () => void
  onSuccess: () => void
}

export default function BulkReturnModal({ items, onClose, onSuccess }: Props) {
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  async function handleReturn() {
    setSubmitting(true); setError('')
    const errors: string[] = []
    let done = 0
    for (const eq of items) {
      const recordId = eq.borrowRecords[0]?.id
      if (!recordId) { done++; setProgress(done); continue }
      const res = await fetch(`/api/borrow/${recordId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notes[eq.id] ?? '' }),
      })
      if (!res.ok) {
        const d = await res.json()
        errors.push(`${eq.name}: ${d.error}`)
      }
      done++
      setProgress(done)
    }
    if (errors.length > 0) setError(errors.join('\n'))
    else onSuccess()
    setSubmitting(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-800">📥 คืนรวม ({items.length} รายการ)</h3>
            <p className="text-xs text-gray-400 mt-0.5">ใส่หมายเหตุแต่ละรายการ (ถ้ามี)</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none ml-2">&times;</button>
        </div>
        <div className="p-4 space-y-4">
          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {items.map(eq => (
              <div key={eq.id} className="bg-gray-50 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <span className="text-green-500 text-base">✓</span>
                  <span className="font-medium">{eq.name}</span>
                  {eq.assetCode && <span className="text-xs text-gray-400 font-mono">{eq.assetCode}</span>}
                </div>
                <input
                  type="text"
                  placeholder="หมายเหตุ (สภาพครุภัณฑ์ ฯลฯ)"
                  value={notes[eq.id] ?? ''}
                  onChange={e => setNotes(prev => ({ ...prev, [eq.id]: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                />
              </div>
            ))}
          </div>

          {submitting && (
            <div className="bg-green-50 rounded-xl p-3">
              <div className="flex justify-between text-xs text-green-700 mb-1.5">
                <span>กำลังบันทึกการคืน...</span>
                <span>{progress}/{items.length}</span>
              </div>
              <div className="w-full bg-green-100 rounded-full h-2">
                <div className="bg-green-600 h-2 rounded-full transition-all" style={{ width: `${(progress / items.length) * 100}%` }} />
              </div>
            </div>
          )}

          {error && <p className="text-red-500 text-xs whitespace-pre-line bg-red-50 rounded-lg p-2">{error}</p>}

          <div className="flex gap-2">
            <button onClick={onClose} disabled={submitting} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 transition">
              ยกเลิก
            </button>
            <button onClick={handleReturn} disabled={submitting} className="flex-1 py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50 transition">
              {submitting ? `กำลังคืน ${progress}/${items.length}...` : `📥 ยืนยันคืน ${items.length} รายการ`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
