'use client'
import { useState } from 'react'
import ThaiDateInput from './ThaiDateInput'

type Equipment = { id: string; name: string; assetCode?: string; set: { name: string } }

type ItemDue = { dueDate: string; noDueDate: boolean }

type Props = {
  items: Equipment[]
  onClose: () => void
  onSuccess: () => void
}

export default function BulkBorrowModal({ items, onClose, onSuccess }: Props) {
  const [employeeId, setEmployeeId] = useState('')
  const [borrowerName, setBorrowerName] = useState('')
  const [borrowerEmail, setBorrowerEmail] = useState('')
  const [borrowerPhone, setBorrowerPhone] = useState('')
  const [itemDues, setItemDues] = useState<Record<string, ItemDue>>(() =>
    Object.fromEntries(items.map(eq => [eq.id, { dueDate: '', noDueDate: false }]))
  )
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  function setDue(id: string, patch: Partial<ItemDue>) {
    setItemDues(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!borrowerName.trim()) { setError('กรุณากรอกชื่อ-นามสกุล'); return }
    const missing = items.find(eq => !itemDues[eq.id].noDueDate && !itemDues[eq.id].dueDate)
    if (missing) { setError(`กรุณาระบุวันคืนของ "${missing.name}" หรือเลือก "ไม่กำหนด"`); return }
    const past = items.find(eq => { const { dueDate, noDueDate } = itemDues[eq.id]; return !noDueDate && dueDate && new Date(dueDate) < new Date(new Date().toDateString()) })
    if (past) { setError(`วันกำหนดคืนของ "${past.name}" เป็นวันในอดีต`); return }
    setSubmitting(true); setError('')

    let done = 0
    const errors: string[] = []
    for (const eq of items) {
      const { dueDate, noDueDate } = itemDues[eq.id]
      const res = await fetch('/api/borrow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equipmentId: eq.id, employeeId, borrowerName, borrowerEmail, borrowerPhone, dueDate: noDueDate ? null : dueDate, noDueDate }),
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
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg my-4">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-800">📤 ยืมรวม ({items.length} รายการ)</h3>
            <p className="text-xs text-gray-400 mt-0.5">กรอกข้อมูลผู้ยืมครั้งเดียว กำหนดวันคืนแยกแต่ละชิ้นได้</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none ml-2">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* ข้อมูลผู้ยืม */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">ข้อมูลผู้ยืม</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">รหัสพนักงาน</label>
                <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="รหัสพนักงาน" value={employeeId} onChange={e => setEmployeeId(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">ชื่อ-นามสกุล <span className="text-red-500">*</span></label>
                <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="ชื่อ-นามสกุล" value={borrowerName} onChange={e => setBorrowerName(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">อีเมล</label>
                <input type="email" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="email@example.com" value={borrowerEmail} onChange={e => setBorrowerEmail(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">เบอร์โทรศัพท์</label>
                <input type="tel" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0812345678" value={borrowerPhone} onChange={e => setBorrowerPhone(e.target.value)} />
              </div>
            </div>
          </div>

          {/* วันคืนแต่ละรายการ */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">กำหนดวันคืนแต่ละรายการ</p>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {items.map(eq => {
                const due = itemDues[eq.id]
                return (
                  <div key={eq.id} className="bg-gray-50 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-blue-500">•</span>
                      <span className="font-medium text-gray-800">{eq.name}</span>
                      {eq.assetCode && <span className="text-xs text-gray-400 font-mono">{eq.assetCode}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <ThaiDateInput value={due.dueDate} onChange={v => setDue(eq.id, { dueDate: v })} disabled={due.noDueDate} />
                      </div>
                      <label className="flex items-center gap-1.5 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={due.noDueDate}
                          onChange={e => setDue(eq.id, { noDueDate: e.target.checked, dueDate: e.target.checked ? '' : due.dueDate })}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span className="text-xs text-gray-500 whitespace-nowrap">ไม่กำหนด</span>
                      </label>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {submitting && (
            <div className="bg-blue-50 rounded-xl p-3">
              <div className="flex justify-between text-xs text-blue-700 mb-1.5">
                <span>กำลังบันทึก...</span>
                <span>{progress}/{items.length}</span>
              </div>
              <div className="w-full bg-blue-100 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${(progress / items.length) * 100}%` }} />
              </div>
            </div>
          )}

          {error && <p className="text-red-500 text-xs whitespace-pre-line bg-red-50 rounded-lg p-2">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} disabled={submitting} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 transition">
              ยกเลิก
            </button>
            <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
              {submitting ? `กำลังยืม ${progress}/${items.length}...` : `✅ ยืม ${items.length} รายการ`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
