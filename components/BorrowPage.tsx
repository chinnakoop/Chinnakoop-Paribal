'use client'
import { useState, useEffect, use } from 'react'
import BorrowModal from './BorrowModal'

type Equipment = {
  id: string; name: string; assetCode?: string; brand?: string; model?: string
  serialNumber?: string; description?: string; status: string
  set: { name: string }
  borrowRecords: BorrowRecord[]
}
type BorrowRecord = {
  id: string; employeeId?: string; borrowerName: string; borrowerEmail?: string; borrowerPhone?: string
  borrowDate: string; dueDate?: string; noDueDate: boolean; returnDate?: string; status: string; notes?: string
}

export default function BorrowPage({ paramsPromise }: { paramsPromise: Promise<{ id: string }> }) {
  const { id } = use(paramsPromise)
  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [showBorrow, setShowBorrow] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [returning, setReturning] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { fetchEquipment() }, [id])

  async function fetchEquipment() {
    setLoading(true)
    const res = await fetch(`/api/equipment/${id}`)
    if (!res.ok) { setNotFound(true); setLoading(false); return }
    setEquipment(await res.json())
    setLoading(false)
  }

  async function handleReturn(recordId: string) {
    if (!confirm('ยืนยันการคืนครุภัณฑ์?')) return
    setReturning(true); setError('')
    const res = await fetch(`/api/borrow/${recordId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    if (res.ok) {
      setSuccessMsg(`คืน "${equipment?.name}" สำเร็จแล้ว ขอบคุณที่นำมาคืน!`)
      fetchEquipment()
    } else {
      const data = await res.json()
      setError(data.error ?? 'เกิดข้อผิดพลาด')
    }
    setReturning(false)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-gray-400 text-center"><div className="text-4xl mb-2 animate-pulse">⏳</div><p>กำลังโหลด...</p></div>
    </div>
  )

  if (notFound || !equipment) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-gray-400 text-center"><div className="text-5xl mb-3">❌</div><p>ไม่พบครุภัณฑ์นี้</p></div>
    </div>
  )

  const activeBorrow = equipment.borrowRecords.find(r => r.status === 'borrowed')

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 flex items-start justify-center pt-8 pb-12">
      <div className="w-full max-w-sm space-y-4">
        {/* Success banner */}
        {successMsg && (
          <div className="bg-green-500 text-white rounded-2xl p-4 text-center shadow-lg">
            <div className="text-3xl mb-1">✅</div>
            <p className="font-semibold">{successMsg}</p>
          </div>
        )}

        {/* Equipment Info */}
        <div className="bg-white rounded-2xl shadow-lg p-5">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-2xl shrink-0">📦</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-gray-400">{equipment.set.name}</p>
                  <h1 className="text-lg font-bold text-gray-800 leading-tight">{equipment.name}</h1>
                </div>
                <span className={`shrink-0 px-2.5 py-1 text-xs rounded-full font-semibold ${equipment.status === 'available' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                  {equipment.status === 'available' ? 'ว่าง' : 'ถูกยืม'}
                </span>
              </div>
              <div className="mt-2 space-y-0.5 text-xs text-gray-500">
                {equipment.assetCode && <p>🏷 รหัส: <span className="font-mono font-medium">{equipment.assetCode}</span></p>}
                {(equipment.brand || equipment.model) && <p>🔧 {[equipment.brand, equipment.model].filter(Boolean).join(' · ')}</p>}
                {equipment.serialNumber && <p>🔢 S/N: <span className="font-mono">{equipment.serialNumber}</span></p>}
                {equipment.description && <p>📝 {equipment.description}</p>}
              </div>
            </div>
          </div>

          {activeBorrow && (
            <div className="mt-4 bg-orange-50 border border-orange-100 rounded-xl p-3 text-sm text-gray-600 space-y-1">
              <p className="font-semibold text-orange-700">ข้อมูลการยืม</p>
              <p>👤 ผู้ยืม: <span className="font-medium">{activeBorrow.borrowerName}</span></p>
              {activeBorrow.employeeId && <p>🪪 รหัสพนักงาน: {activeBorrow.employeeId}</p>}
              {activeBorrow.borrowerPhone && <p>📱 โทร: {activeBorrow.borrowerPhone}</p>}
              <p>📅 วันยืม: {new Date(activeBorrow.borrowDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p>⏰ กำหนดคืน: <span className="font-semibold text-orange-600">
                {activeBorrow.noDueDate ? 'ไม่กำหนด' : activeBorrow.dueDate ? new Date(activeBorrow.dueDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
              </span></p>
              {activeBorrow.notes && <p>📝 หมายเหตุ: {activeBorrow.notes}</p>}
            </div>
          )}
        </div>

        {/* Action buttons */}
        {error && <p className="text-red-600 text-sm text-center bg-red-50 rounded-xl py-2 px-4">{error}</p>}

        {equipment.status === 'available' && !successMsg && (
          <button
            onClick={() => setShowBorrow(true)}
            className="w-full py-4 bg-blue-600 text-white text-base font-semibold rounded-2xl shadow-lg hover:bg-blue-700 active:scale-95 transition"
          >
            📤 ยืมครุภัณฑ์
          </button>
        )}

        {equipment.status === 'borrowed' && activeBorrow && !successMsg && (
          <button
            onClick={() => handleReturn(activeBorrow.id)}
            disabled={returning}
            className="w-full py-4 bg-green-600 text-white text-base font-semibold rounded-2xl shadow-lg hover:bg-green-700 active:scale-95 disabled:opacity-60 transition"
          >
            {returning ? '⏳ กำลังบันทึก...' : '📥 คืนครุภัณฑ์'}
          </button>
        )}

        {/* Recent history */}
        {equipment.borrowRecords.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">ประวัติการยืม (ล่าสุด)</h3>
            <div className="space-y-2">
              {equipment.borrowRecords.slice(0, 5).map(r => (
                <div key={r.id} className="flex items-center justify-between text-xs text-gray-500">
                  <div>
                    <span className="font-medium text-gray-700">{r.borrowerName}</span>
                    {r.employeeId && <span className="text-gray-400 ml-1">({r.employeeId})</span>}
                    <div className="text-gray-400">{new Date(r.borrowDate).toLocaleDateString('th-TH')}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full ${r.status === 'borrowed' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>
                    {r.status === 'borrowed' ? 'ยืมอยู่' : 'คืนแล้ว'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showBorrow && (
        <BorrowModal
          equipment={equipment}
          onClose={() => setShowBorrow(false)}
          onSuccess={() => {
            setShowBorrow(false)
            setSuccessMsg(`ยืม "${equipment.name}" สำเร็จแล้ว!`)
            fetchEquipment()
          }}
        />
      )}
    </div>
  )
}
