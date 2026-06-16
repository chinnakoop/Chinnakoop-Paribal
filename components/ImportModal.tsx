'use client'
import { useState, useRef } from 'react'

type Props = { setId: string; onClose: () => void; onDone: () => void }

export default function ImportModal({ setId, onClose, onDone }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleImport() {
    if (!file) return
    setLoading(true); setResult(null)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('setId', setId)
    const res = await fetch('/api/import', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) {
      setResult(`✅ นำเข้าสำเร็จ ${data.created} รายการ${data.skipped > 0 ? ` (ข้าม ${data.skipped} แถว)` : ''}`)
      setTimeout(onDone, 2000)
    } else {
      setResult(`❌ ${data.error ?? 'เกิดข้อผิดพลาด'}`)
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-gray-800">📥 Import จาก Excel</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-4 space-y-4">
          <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-800 space-y-1">
            <p className="font-semibold">รูปแบบหัวคอลัมน์ที่รองรับ:</p>
            <table className="w-full text-xs border-collapse mt-1">
              <thead>
                <tr className="bg-blue-100">
                  <th className="text-left px-2 py-1 rounded-l">คอลัมน์ (ภาษาไทย)</th>
                  <th className="text-left px-2 py-1 rounded-r">คอลัมน์ (English)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {[
                  ['รหัสสินทรัพย์/เครื่องมือเครื่องใช้', 'assetCode / code'],
                  ['รายละเอียด', 'name / description'],
                  ['ยี่ห้อ', 'brand'],
                  ['รุ่น', 'model'],
                  ['หมายเลขเครื่อง', 'serial / serialNumber'],
                ].map(([th, en]) => (
                  <tr key={th}>
                    <td className="px-2 py-1 font-medium">{th}</td>
                    <td className="px-2 py-1 text-blue-600">{en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-blue-500 mt-2">* ต้องมีคอลัมน์ "รายละเอียด" หรือ "รหัสสินทรัพย์" อย่างน้อย 1 คอลัมน์</p>
          </div>

          <div
            className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 transition"
            onClick={() => fileRef.current?.click()}
          >
            {file ? (
              <p className="text-sm text-gray-700 font-medium">📄 {file.name}</p>
            ) : (
              <>
                <p className="text-2xl mb-1">📊</p>
                <p className="text-sm text-gray-500">คลิกเพื่อเลือกไฟล์ .xlsx / .xls</p>
              </>
            )}
            <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => { setFile(e.target.files?.[0] ?? null); setResult(null) }} />
          </div>

          {result && (
            <p className={`text-sm text-center font-medium ${result.startsWith('✅') ? 'text-green-600' : 'text-red-500'}`}>{result}</p>
          )}

          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">
              ยกเลิก
            </button>
            <button
              onClick={handleImport}
              disabled={!file || loading}
              className="flex-1 py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50 transition"
            >
              {loading ? '⏳ กำลัง Import...' : '📥 Import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
