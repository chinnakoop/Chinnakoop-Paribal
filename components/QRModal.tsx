'use client'
import { useState } from 'react'
import PrintQRModal from './PrintQRModal'

type Equipment = { id: string; name: string; assetCode?: string; serialNumber?: string; brand?: string; model?: string }

type Props = {
  equipment: Equipment
  baseUrl: string
  onClose: () => void
}

export default function QRModal({ equipment, onClose }: Props) {
  const host = typeof window !== 'undefined' ? window.location.origin : ''
  const borrowUrl = `${host}/borrow/${equipment.id}`
  const qrSrc = `/api/qr/${equipment.id}`
  const [showPrint, setShowPrint] = useState(false)

  return (
    <>
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-800">🔲 QR Code</h3>
            <p className="text-xs text-gray-500 mt-0.5">{equipment.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-6 flex flex-col items-center gap-3">
          <div className="border-2 border-gray-100 rounded-2xl p-3">
            <img src={qrSrc} alt="QR Code" className="w-48 h-48" />
          </div>

          <div className="text-center space-y-1">
            {equipment.assetCode && <p className="text-sm font-medium text-gray-700">รหัส: {equipment.assetCode}</p>}
            {equipment.serialNumber && <p className="text-xs text-gray-500">S/N: {equipment.serialNumber}</p>}
          </div>

          <div className="w-full bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-400 mb-1">URL สำหรับมือถือ</p>
            <p className="text-xs font-mono text-blue-600 break-all">{borrowUrl}</p>
          </div>

          <div className="flex gap-2 w-full">
            <button
              onClick={() => setShowPrint(true)}
              className="flex-1 py-2.5 bg-blue-600 text-white text-sm rounded-xl hover:bg-blue-700 transition font-medium"
            >
              🖨 พิมพ์ Sticker
            </button>
            <a
              href={qrSrc}
              download={`qr-${equipment.assetCode || equipment.id}.svg`}
              className="flex-1 py-2.5 bg-gray-100 text-gray-700 text-sm rounded-xl hover:bg-gray-200 transition text-center font-medium"
            >
              💾 ดาวน์โหลด
            </a>
          </div>

          <p className="text-xs text-gray-400 text-center">
            มือถือต้องเชื่อมต่อ Wi-Fi เดียวกับเครื่องคอม
          </p>
        </div>
      </div>
    </div>

    {showPrint && (
      <PrintQRModal
        items={[equipment]}
        setName={equipment.name}
        onClose={() => setShowPrint(false)}
      />
    )}
    </>
  )
}
