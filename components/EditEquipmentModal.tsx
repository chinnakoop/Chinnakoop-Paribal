'use client'
import { useState } from 'react'

type Equipment = { id: string; assetCode?: string; name: string; brand?: string; model?: string; serialNumber?: string; description?: string }

type Props = { equipment: Equipment; onClose: () => void; onDone: () => void }

export default function EditEquipmentModal({ equipment, onClose, onDone }: Props) {
  const [assetCode, setAssetCode] = useState(equipment.assetCode ?? '')
  const [name, setName] = useState(equipment.name)
  const [brand, setBrand] = useState(equipment.brand ?? '')
  const [model, setModel] = useState(equipment.model ?? '')
  const [serialNumber, setSerialNumber] = useState(equipment.serialNumber ?? '')
  const [description, setDescription] = useState(equipment.description ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('กรุณากรอกรายละเอียด'); return }
    setLoading(true); setError('')
    const res = await fetch(`/api/equipment/${equipment.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assetCode, name, brand, model, serialNumber, description }),
    })
    if (res.ok) onDone()
    else { const d = await res.json(); setError(d.error ?? 'เกิดข้อผิดพลาด') }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-gray-800">✏️ แก้ไขครุภัณฑ์</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">รหัสสินทรัพย์/เครื่องมือเครื่องใช้</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={assetCode} onChange={e => setAssetCode(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">รายละเอียด <span className="text-red-500">*</span></label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">ยี่ห้อ</label>
              <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={brand} onChange={e => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">รุ่น</label>
              <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={model} onChange={e => setModel(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">หมายเลขเครื่อง</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={serialNumber} onChange={e => setSerialNumber(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">หมายเหตุ</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">ยกเลิก</button>
            <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
              {loading ? 'กำลังบันทึก...' : '💾 บันทึก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
