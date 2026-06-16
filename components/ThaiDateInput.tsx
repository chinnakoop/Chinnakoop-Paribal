'use client'
import { useState } from 'react'

const MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']

type Props = {
  value: string        // ISO yyyy-mm-dd (ค.ศ.)
  onChange: (v: string) => void
  disabled?: boolean
}

function isoToThai(iso: string) {
  if (!iso) return { d: '', m: '', y: '' }
  const [y, m, d] = iso.split('-')
  return { d: String(parseInt(d)), m: String(parseInt(m)), y: String(parseInt(y) + 543) }
}

export default function ThaiDateInput({ value, onChange, disabled }: Props) {
  const init = isoToThai(value)
  const [d, setD] = useState(init.d)
  const [m, setM] = useState(init.m)
  const [y, setY] = useState(init.y)

  function emit(nd: string, nm: string, ny: string) {
    const di = parseInt(nd), mi = parseInt(nm), yi = parseInt(ny)
    if (di && mi && yi >= 2400) {
      const ce = yi - 543
      const date = new Date(ce, mi - 1, di)
      // ถ้า JS roll over (เช่น 31 มิย. → 1 กค.) แสดงว่าวันไม่มีจริง
      if (date.getFullYear() !== ce || date.getMonth() !== mi - 1 || date.getDate() !== di) {
        onChange('')
        return
      }
      onChange(`${ce}-${String(mi).padStart(2,'0')}-${String(di).padStart(2,'0')}`)
    } else {
      onChange('')
    }
  }

  const isPast = !!value && new Date(value) < new Date(new Date().toDateString())

  return (
    <div className={`space-y-1 ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      <div className="flex gap-1.5">
        <input
          type="number"
          placeholder="วัน"
          min={1} max={31}
          value={d}
          onChange={e => { setD(e.target.value); emit(e.target.value, m, y) }}
          className="w-16 border border-gray-300 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <select
          value={m}
          onChange={e => { setM(e.target.value); emit(d, e.target.value, y) }}
          className="flex-1 border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">เดือน</option>
          {MONTHS.map((name, i) => (
            <option key={i+1} value={String(i+1)}>{name}</option>
          ))}
        </select>
        <input
          type="number"
          placeholder="ปี พ.ศ."
          value={y}
          onChange={e => { setY(e.target.value); emit(d, m, e.target.value) }}
          className="w-24 border border-gray-300 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>
      {isPast && (
        <p className="text-xs text-orange-500 flex items-center gap-1">⚠️ วันที่ที่เลือกเป็นวันในอดีต</p>
      )}
    </div>
  )
}
