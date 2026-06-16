'use client'
import { useState } from 'react'

type Equipment = { id: string; name: string; assetCode?: string; brand?: string; model?: string }

type Props = {
  items: Equipment[]
  setName: string
  onClose: () => void
}

const PRESETS = [
  { label: '50×50 mm', w: 50, h: 50 },
  { label: '60×40 mm', w: 60, h: 40 },
  { label: '70×50 mm', w: 70, h: 50 },
  { label: '100×100 mm', w: 100, h: 100 },
  { label: 'กำหนดเอง', w: 0, h: 0 },
]

export default function PrintQRModal({ items, setName, onClose }: Props) {
  const [preset, setPreset] = useState(0)
  const [w, setW] = useState(50)
  const [h, setH] = useState(50)
  const [cols, setCols] = useState(4)
  const [showAsset, setShowAsset] = useState(true)
  const [showBrand, setShowBrand] = useState(true)
  const [qrSize, setQrSize] = useState(70) // % of sticker width

  function handlePreset(i: number) {
    setPreset(i)
    if (PRESETS[i].w) { setW(PRESETS[i].w); setH(PRESETS[i].h) }
  }

  function doPrint() {
    const base = window.location.origin
    const stickerItems = items.map(eq => `
      <div class="sticker">
        <img src="${base}/api/qr/${eq.id}" style="width:${qrSize}%;height:auto" />
        <div class="name">${eq.name}</div>
        ${showAsset && eq.assetCode ? `<div class="sub">${eq.assetCode}</div>` : ''}
        ${showBrand && eq.brand ? `<div class="sub">${eq.brand}${eq.model ? ' ' + eq.model : ''}</div>` : ''}
      </div>
    `).join('')

    const win = window.open('', '_blank')!
    win.document.write(`
      <html>
      <head>
        <title>QR Stickers — ${setName}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0 }
          body { font-family: sans-serif; background: white }
          .grid {
            display: grid;
            grid-template-columns: repeat(${cols}, ${w}mm);
            gap: 2mm;
            padding: 5mm;
          }
          .sticker {
            width: ${w}mm;
            height: ${h}mm;
            border: 0.5px dashed #ccc;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 2mm;
            overflow: hidden;
            break-inside: avoid;
          }
          .sticker img { display: block; }
          .name {
            font-size: ${Math.max(6, Math.round(w * 0.14))}px;
            font-weight: 600;
            text-align: center;
            margin-top: 1mm;
            word-break: break-word;
            line-height: 1.2;
          }
          .sub {
            font-size: ${Math.max(5, Math.round(w * 0.11))}px;
            color: #666;
            text-align: center;
            font-family: monospace;
            line-height: 1.2;
          }
          @media print {
            body { margin: 0 }
            .grid { padding: 0; gap: 0 }
            .sticker { border: 0.5px dashed #ddd }
          }
        </style>
      </head>
      <body>
        <div class="grid">${stickerItems}</div>
        <script>
          // wait for QR images to load then print
          const imgs = document.querySelectorAll('img')
          let loaded = 0
          imgs.forEach(img => {
            if (img.complete) { loaded++; if (loaded === imgs.length) window.print() }
            else img.onload = () => { loaded++; if (loaded === imgs.length) window.print() }
          })
          if (imgs.length === 0) window.print()
        </script>
      </body>
      </html>
    `)
    win.document.close()
  }

  const isCustom = preset === PRESETS.length - 1

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="font-semibold text-gray-800">🖨 พิมพ์ QR Sticker</h3>
            <p className="text-xs text-gray-400 mt-0.5">{items.length} รายการ · {setName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>

        <div className="p-4 space-y-4">
          {/* ขนาด preset */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ขนาด Sticker</label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p, i) => (
                <button key={i} onClick={() => handlePreset(i)}
                  className={`px-3 py-1.5 text-sm rounded-lg border transition ${preset === i ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 text-gray-600 hover:border-blue-300'}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* กำหนดเอง */}
          {isCustom && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">กว้าง (mm)</label>
                <input type="number" min={20} max={200} value={w} onChange={e => setW(+e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">สูง (mm)</label>
                <input type="number" min={20} max={200} value={h} onChange={e => setH(+e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          )}

          {/* ตัวเลือก layout */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">จำนวนคอลัมน์</label>
              <input type="number" min={1} max={10} value={cols} onChange={e => setCols(+e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">ขนาด QR (% ของ sticker)</label>
              <input type="number" min={30} max={90} value={qrSize} onChange={e => setQrSize(+e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          {/* แสดงข้อมูล */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ข้อมูลบน Sticker</label>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={showAsset} onChange={e => setShowAsset(e.target.checked)} className="w-4 h-4 rounded text-blue-600" />
                <span className="text-sm text-gray-700">รหัสสินทรัพย์</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={showBrand} onChange={e => setShowBrand(e.target.checked)} className="w-4 h-4 rounded text-blue-600" />
                <span className="text-sm text-gray-700">ยี่ห้อ/รุ่น</span>
              </label>
            </div>
          </div>

          {/* Preview info */}
          <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-500">
            Sticker: <span className="font-medium text-gray-700">{w}×{h} mm</span> · {cols} คอลัมน์ · QR {qrSize}%
          </div>

          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-2.5 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition">ยกเลิก</button>
            <button onClick={doPrint} className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition">🖨 พิมพ์</button>
          </div>
        </div>
      </div>
    </div>
  )
}
