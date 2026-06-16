'use client'
import { useState, useEffect, useRef } from 'react'
import BorrowModal from './BorrowModal'
import ReturnNoteModal from './ReturnNoteModal'

type BorrowRecord = { id: string; borrowerName: string; dueDate?: string; noDueDate: boolean; status: string }
type Equipment = {
  id: string; name: string; assetCode?: string; brand?: string; model?: string
  serialNumber?: string; status: string
  set: { id: string; name: string }
  borrowRecords: BorrowRecord[]
}

type Props = { onNavigate?: (setId: string, equipmentId: string) => void }

export default function GlobalSearch({ onNavigate }: Props) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Equipment[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [borrowEq, setBorrowEq] = useState<Equipment | null>(null)
  const [returnRecord, setReturnRecord] = useState<{ recordId: string; equipmentName: string; borrowerName: string } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  function handleChange(v: string) {
    setQ(v)
    clearTimeout(timer.current)
    if (!v.trim()) { setResults([]); setOpen(false); return }
    timer.current = setTimeout(async () => {
      setLoading(true)
      const res = await fetch(`/api/search?q=${encodeURIComponent(v)}`)
      setResults(await res.json())
      setOpen(true)
      setLoading(false)
    }, 300)
  }

  function handleRefresh() {
    setBorrowEq(null); setReturnRecord(null); setQ(''); setResults([]); setOpen(false)
  }

  return (
    <div ref={ref} className="relative w-72">
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
        <input
          className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
          placeholder="ค้นหาข้ามทุกชุด..."
          value={q}
          onChange={e => handleChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
        />
        {loading && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 animate-pulse">...</span>}
      </div>

      {open && results.length > 0 && (
        <div className="absolute top-full mt-1 w-[420px] right-0 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 max-h-96 overflow-y-auto">
          <div className="px-3 py-2 border-b text-xs text-gray-400 font-medium">พบ {results.length} รายการ</div>
          {results.map(eq => {
            const active = eq.borrowRecords[0]
            const overdue = active && !active.noDueDate && active.dueDate && new Date(active.dueDate) < new Date()
            return (
              <div key={eq.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 border-b last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-gray-800 truncate">{eq.name}</span>
                    <span className={`shrink-0 px-1.5 py-0.5 text-xs rounded-full ${eq.status === 'available' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                      {eq.status === 'available' ? 'ว่าง' : 'ถูกยืม'}
                    </span>
                    {overdue && <span className="text-xs text-red-500">⚠️ เกินกำหนด</span>}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {eq.set.name}
                    {eq.assetCode && ` · ${eq.assetCode}`}
                    {eq.brand && ` · ${eq.brand} ${eq.model ?? ''}`}
                  </div>
                  {active && (
                    <div className="text-xs text-orange-600 mt-0.5">
                      ผู้ยืม: {active.borrowerName} · คืน: {active.noDueDate ? 'ไม่กำหนด' : active.dueDate ? new Date(active.dueDate).toLocaleDateString('th-TH') : '-'}
                    </div>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  {onNavigate && (
                    <button onClick={() => { onNavigate(eq.set.id, eq.id); setOpen(false); setQ('') }} className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition">
                      ไปที่ชุด
                    </button>
                  )}
                  {eq.status === 'available' ? (
                    <button onClick={() => { setBorrowEq(eq); setOpen(false) }} className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition">
                      📤 ยืม
                    </button>
                  ) : active && (
                    <button onClick={() => { setReturnRecord({ recordId: active.id, equipmentName: eq.name, borrowerName: active.borrowerName }); setOpen(false) }} className="px-2 py-1 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition">
                      📥 คืน
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {open && q && results.length === 0 && !loading && (
        <div className="absolute top-full mt-1 w-72 bg-white rounded-xl shadow-xl border border-gray-100 z-50 px-4 py-6 text-center text-gray-400 text-sm">
          ไม่พบครุภัณฑ์ที่ตรงกับ &ldquo;{q}&rdquo;
        </div>
      )}

      {borrowEq && (
        <BorrowModal equipment={borrowEq} onClose={() => setBorrowEq(null)} onSuccess={handleRefresh} />
      )}
      {returnRecord && (
        <ReturnNoteModal {...returnRecord} onClose={() => setReturnRecord(null)} onDone={handleRefresh} />
      )}
    </div>
  )
}
