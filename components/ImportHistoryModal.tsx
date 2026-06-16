'use client'
import { useState, useRef } from 'react'

type Props = { onClose: () => void; onDone: () => void }

export default function ImportHistoryModal({ onClose, onDone }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success: number; skipped: number; errors: string[] } | null>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleSubmit() {
    if (!file) return
    setLoading(true); setError(''); setResult(null)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/import-history', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok) setError(data.error ?? 'เกิดข้อผิดพลาด')
    else setResult(data)
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-800">📋 Import ประวัติยืม-คืน</h3>
            <p className="text-xs text-gray-400 mt-0.5">รองรับไฟล์ .xlsx ที่มีคอลัมน์ตามรูปแบบ</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>

        <div className="p-4 space-y-4">
          {/* format hint */}
          <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-500 space-y-1">
            <p className="font-medium text-gray-700 mb-1">คอลัมน์ที่ต้องมีในไฟล์ (เรียงตามลำดับ):</p>
            <p>ลำดับที่ · ชุดครุภัณฑ์ · <span className="text-blue-600 font-medium">รหัสสินทรัพย์*</span> · ครุภัณฑ์ · รหัสพนักงาน · <span className="text-blue-600 font-medium">ชื่อผู้ยืม*</span> · อีเมล · เบอร์โทร · วันที่ยืม · กำหนดคืน · วันที่คืน · <span className="text-blue-600 font-medium">สถานะ*</span> · หมายเหตุ</p>
            <p className="text-gray-400 mt-1">วันที่ใช้รูปแบบ พ.ศ. (16/6/2569) · สถานะ: "ยืมอยู่" หรือ "คืนแล้ว" · กำหนดคืน: "ไม่กำหนด" หรือวันที่</p>
          </div>

          {!result ? (
            <>
              <div
                onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition"
              >
                <div className="text-3xl mb-2">📂</div>
                <p className="text-sm font-medium text-gray-700">{file ? file.name : 'คลิกเพื่อเลือกไฟล์ .xlsx'}</p>
                {file && <p className="text-xs text-gray-400 mt-1">{(file.size / 1024).toFixed(1)} KB</p>}
                <input ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden"
                  onChange={e => setFile(e.target.files?.[0] ?? null)} />
              </div>

              {error && <p className="text-red-500 text-sm bg-red-50 rounded-lg p-2">{error}</p>}

              <div className="flex gap-2">
                <button onClick={onClose} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">ยกเลิก</button>
                <button onClick={handleSubmit} disabled={!file || loading}
                  className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                  {loading ? 'กำลัง Import...' : '📥 Import'}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="bg-green-50 rounded-xl p-4 text-center space-y-2">
                <div className="text-4xl">✅</div>
                <p className="font-semibold text-green-700">Import สำเร็จ</p>
                <div className="grid grid-cols-2 gap-2 text-sm mt-2">
                  <div className="bg-white rounded-lg p-2">
                    <div className="text-2xl font-bold text-green-600">{result.success}</div>
                    <div className="text-xs text-gray-500">นำเข้าสำเร็จ</div>
                  </div>
                  <div className="bg-white rounded-lg p-2">
                    <div className="text-2xl font-bold text-gray-400">{result.skipped}</div>
                    <div className="text-xs text-gray-500">ข้ามแถว</div>
                  </div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="bg-orange-50 rounded-xl p-3 max-h-32 overflow-y-auto">
                  <p className="text-xs font-medium text-orange-700 mb-1">ไม่พบรหัสสินทรัพย์ ({result.errors.length} รายการ):</p>
                  {result.errors.map((e, i) => <p key={i} className="text-xs text-orange-600">{e}</p>)}
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => { setResult(null); setFile(null) }} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">Import อีกไฟล์</button>
                <button onClick={onDone} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition">เสร็จสิ้น</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
