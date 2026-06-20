'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import QRModal from './QRModal'
import PrintQRModal from './PrintQRModal'
import ImportHistoryModal from './ImportHistoryModal'
import ImportModal from './ImportModal'
import BorrowModal from './BorrowModal'
import AddEquipmentModal from './AddEquipmentModal'
import BulkBorrowModal from './BulkBorrowModal'
import BulkReturnModal from './BulkReturnModal'
import EditEquipmentModal from './EditEquipmentModal'
import ReturnNoteModal from './ReturnNoteModal'
import ChangePasswordModal from './ChangePasswordModal'
import GlobalSearch from './GlobalSearch'

type EquipmentSet = { id: string; name: string; description?: string; _count: { equipment: number } }
type BorrowRecord = {
  id: string; employeeId?: string; borrowerName: string; borrowerEmail?: string; borrowerPhone?: string
  borrowDate: string; dueDate?: string; noDueDate: boolean; returnDate?: string; status: string; notes?: string
  equipment?: Equipment
}
type Equipment = {
  id: string; setId: string; name: string; assetCode?: string; brand?: string; model?: string
  serialNumber?: string; description?: string; status: string
  borrowRecords: BorrowRecord[]
  set: EquipmentSet
}

export default function AdminDashboard() {
  const router = useRouter()
  const [sets, setSets] = useState<EquipmentSet[]>([])
  const historyTopRef = useRef<HTMLDivElement>(null)
  const [activeSetId, setActiveSetId] = useState<string | null>(null)
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [history, setHistory] = useState<BorrowRecord[]>([])
  const [tab, setTab] = useState<'equipment' | 'history'>('equipment')

  // Modals
  const [qrEquipment, setQrEquipment] = useState<Equipment | null>(null)
  const [borrowEquipment, setBorrowEquipment] = useState<Equipment | null>(null)
  const [editEquipment, setEditEquipment] = useState<Equipment | null>(null)
  const [returnRecord, setReturnRecord] = useState<BorrowRecord | null>(null)
  const [showImport, setShowImport] = useState(false)
  const [showAddEq, setShowAddEq] = useState(false)
  const [showAddSet, setShowAddSet] = useState(false)
  const [showChangePass, setShowChangePass] = useState(false)
  const [showPrintQR, setShowPrintQR] = useState(false)
  const [showImportHistory, setShowImportHistory] = useState(false)
  const [showBulkBorrow, setShowBulkBorrow] = useState(false)
  const [showBulkReturn, setShowBulkReturn] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'borrowed'>('all')
  const [historySearch, setHistorySearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [highlightId, setHighlightId] = useState<string | null>(null)

  // Add set form
  const [newSetName, setNewSetName] = useState('')
  const [newSetDesc, setNewSetDesc] = useState('')

  useEffect(() => { fetchSets() }, [])
  useEffect(() => {
    setSelected(new Set())
    if (activeSetId) {
      fetchEquipment(activeSetId)
      fetchHistory(activeSetId)
    }
  }, [activeSetId, tab])

  async function fetchSets() {
    const res = await fetch('/api/equipment-sets')
    const data = await res.json()
    setSets(data)
    if (data.length > 0 && !activeSetId) setActiveSetId(data[0].id)
  }

  async function fetchEquipment(setId: string, scrollToId?: string) {
    const res = await fetch(`/api/equipment?setId=${setId}`)
    setEquipment(await res.json())
    if (scrollToId) {
      setTimeout(() => {
        const el = document.getElementById(`eq-row-${scrollToId}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          setHighlightId(scrollToId)
          setTimeout(() => setHighlightId(null), 2500)
        }
      }, 100)
    }
  }

  async function fetchHistory(setId?: string) {
    const id = setId ?? activeSetId
    const res = await fetch(id ? `/api/borrow?setId=${id}` : '/api/borrow')
    setHistory(await res.json())
  }

  async function logout() {
    await fetch('/api/auth', { method: 'DELETE' })
    router.push('/admin/login')
  }

  async function createSet() {
    if (!newSetName.trim()) return
    await fetch('/api/equipment-sets', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newSetName, description: newSetDesc }),
    })
    setNewSetName(''); setNewSetDesc(''); setShowAddSet(false)
    await fetchSets()
  }

  async function deleteSet(id: string) {
    if (!confirm('ลบชุดครุภัณฑ์นี้? (รายการทั้งหมดจะถูกลบด้วย)')) return
    await fetch(`/api/equipment-sets/${id}`, { method: 'DELETE' })
    if (activeSetId === id) { setActiveSetId(null); setEquipment([]) }
    await fetchSets()
  }

  async function deleteEquipment(id: string) {
    if (!confirm('ลบครุภัณฑ์นี้?')) return
    await fetch(`/api/equipment/${id}`, { method: 'DELETE' })
    if (activeSetId) { await fetchEquipment(activeSetId); await fetchSets() }
  }

  function scrollHistoryTop() {
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 50)
  }

  async function afterBorrow() {
    setBorrowEquipment(null)
    if (activeSetId) {
      await fetchEquipment(activeSetId)
      await fetchHistory(activeSetId)
    }
    await fetchSets()
    setTab('history')
    scrollHistoryTop()
  }

  async function afterReturn() {
    setReturnRecord(null)
    if (activeSetId) {
      await fetchEquipment(activeSetId)
      await fetchHistory(activeSetId)
    }
    setTab('history')
    scrollHistoryTop()
  }

  async function afterBulk() {
    setSelected(new Set()); setShowBulkBorrow(false); setShowBulkReturn(false)
    if (activeSetId) {
      await fetchEquipment(activeSetId)
      await fetchHistory(activeSetId)
    }
    await fetchSets()
    setTab('history')
    scrollHistoryTop()
  }

  function toggleSelect(id: string) {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }
  function toggleSelectAll(ids: string[]) {
    setSelected(prev => ids.every(id => prev.has(id)) ? new Set() : new Set(ids))
  }

  function printAllQR() {
    const base = window.location.origin
    const w = window.open('', '_blank')!
    const items = filtered.map(eq => `
      <div class="item">
        <img src="${base}/api/qr/${eq.id}" />
        <div class="name">${eq.name}</div>
        ${eq.assetCode ? `<div class="code">${eq.assetCode}</div>` : ''}
        ${eq.brand ? `<div class="sub">${eq.brand}${eq.model ? ' ' + eq.model : ''}</div>` : ''}
      </div>
    `).join('')
    w.document.write(`
      <html><head><title>QR Codes — ${activeSet?.name}</title>
      <style>
        body{font-family:sans-serif;margin:0;padding:16px}
        .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
        .item{border:1px solid #ddd;border-radius:8px;padding:12px;text-align:center;break-inside:avoid}
        img{width:140px;height:140px}
        .name{font-size:11px;font-weight:600;margin-top:6px;word-break:break-word}
        .code{font-size:10px;color:#666;font-family:monospace}
        .sub{font-size:10px;color:#999}
        @media print{body{padding:0}.grid{gap:8px}}
      </style></head>
      <body><div class="grid">${items}</div>
      <script>window.onload=()=>window.print()</script></body></html>
    `)
    w.document.close()
  }

  const filtered = equipment.filter(eq => {
    const matchSearch = !search || [eq.name, eq.assetCode, eq.brand, eq.model, eq.serialNumber].some(v => v?.toLowerCase().includes(search.toLowerCase()))
    const matchStatus = statusFilter === 'all' || eq.status === statusFilter
    return matchSearch && matchStatus
  })

  const activeSet = sets.find(s => s.id === activeSetId)
  const base = typeof window !== 'undefined' ? window.location.origin : ''

  // Stats
  const totalEq = equipment.length
  const availableEq = equipment.filter(e => e.status === 'available').length
  const borrowedEq = equipment.filter(e => e.status === 'borrowed').length
  const overdueEq = equipment.filter(e => {
    const r = e.borrowRecords[0]
    return r && !r.noDueDate && r.dueDate && new Date(r.dueDate) < new Date()
  }).length

  const selectedAvailable = filtered.filter(eq => selected.has(eq.id) && eq.status === 'available')
  const selectedBorrowed = filtered.filter(eq => selected.has(eq.id) && eq.status === 'borrowed')

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
          <h1 className="text-lg font-bold text-gray-800 shrink-0">📦 ยืม-คืนครุภัณฑ์</h1>
          <div className="flex-1 flex justify-center">
            <GlobalSearch onNavigate={(setId, eqId) => { setTab('equipment'); setActiveSetId(setId); fetchEquipment(setId, eqId) }} />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => router.push('/income-ideas')} className="text-sm text-gray-500 hover:text-gray-700 px-2 py-1 rounded-lg hover:bg-gray-100 transition" title="ไอเดียรายได้เพิ่ม">💡</button>
            <button onClick={() => setShowChangePass(true)} className="text-sm text-gray-500 hover:text-gray-700 px-2 py-1 rounded-lg hover:bg-gray-100 transition" title="ตั้งค่า">⚙️</button>
            <button onClick={logout} className="text-sm text-gray-500 hover:text-red-500 px-2 py-1 rounded-lg hover:bg-gray-100 transition">ออกจากระบบ</button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-4 min-w-0">
        {/* Sidebar */}
        <aside className="w-52 shrink-0">
          <div className="bg-white rounded-xl shadow-sm p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">ชุดครุภัณฑ์</span>
              <button onClick={() => setShowAddSet(true)} className="text-blue-600 hover:text-blue-800 text-lg font-bold leading-none">+</button>
            </div>
            <ul className="space-y-1">
              {sets.map(s => (
                <li key={s.id}>
                  <button
                    onClick={() => { setActiveSetId(s.id); setTab('equipment'); setSearch('') }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${activeSetId === s.id ? 'bg-blue-600 text-white' : 'hover:bg-gray-100 text-gray-700'}`}
                  >
                    <div className="font-medium truncate">{s.name}</div>
                    <div className={`text-xs ${activeSetId === s.id ? 'text-blue-100' : 'text-gray-400'}`}>{s._count.equipment} รายการ</div>
                  </button>
                </li>
              ))}
              {sets.length === 0 && <li className="text-gray-400 text-xs text-center py-4">ยังไม่มีชุด</li>}
            </ul>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0">
          {activeSetId ? (
            <>
              {/* Stats cards */}
              <div className="grid grid-cols-4 gap-3 mb-4">
                {[
                  { label: 'ทั้งหมด', value: totalEq, color: 'bg-blue-50 text-blue-700', border: 'border-blue-100' },
                  { label: 'ว่าง', value: availableEq, color: 'bg-green-50 text-green-700', border: 'border-green-100' },
                  { label: 'ถูกยืม', value: borrowedEq, color: 'bg-orange-50 text-orange-700', border: 'border-orange-100' },
                  { label: 'เกินกำหนด', value: overdueEq, color: overdueEq > 0 ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-400', border: overdueEq > 0 ? 'border-red-100' : 'border-gray-100' },
                ].map(s => (
                  <div key={s.label} className={`${s.color} border ${s.border} rounded-xl p-3 text-center`}>
                    <div className="text-2xl font-bold">{s.value}</div>
                    <div className="text-xs font-medium mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Set header */}
              <div className="bg-white rounded-xl shadow-sm p-4 mb-4 flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">{activeSet?.name}</h2>
                  {activeSet?.description && <p className="text-sm text-gray-500">{activeSet.description}</p>}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => setShowImport(true)} className="px-3 py-1.5 text-sm bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition">📥 Import Excel</button>
                  <button onClick={() => setShowAddEq(true)} className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">+ เพิ่มครุภัณฑ์</button>
                  <a href={`/api/export?type=equipment&setId=${activeSetId}`} className="px-3 py-1.5 text-sm bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition">📤 Export Excel</a>
                  <button onClick={() => setShowPrintQR(true)} className="px-3 py-1.5 text-sm bg-purple-50 text-purple-700 border border-purple-200 rounded-lg hover:bg-purple-100 transition">🖨 พิมพ์ QR ทั้งหมด</button>
                  <button onClick={() => deleteSet(activeSetId)} className="px-3 py-1.5 text-sm bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition">🗑 ลบชุด</button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex gap-2 mb-4">
                {(['equipment', 'history'] as const).map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === t ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 shadow-sm'}`}>
                    {t === 'equipment' ? '📋 รายการครุภัณฑ์' : '📜 ประวัติการยืม-คืน'}
                  </button>
                ))}
                {tab === 'history' && (
                  <div className="ml-auto flex gap-2">
                    <button onClick={() => setShowImportHistory(true)} className="px-3 py-2 text-sm bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition">📋 Import ประวัติ</button>
                    <a href={`/api/export?type=history&setId=${activeSetId}`} className="px-3 py-2 text-sm bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition">📤 Export ประวัติ</a>
                  </div>
                )}
              </div>

              {tab === 'equipment' && (
                <>
                  {/* Search + filter */}
                  <div className="flex gap-2 mb-3">
                    <input type="text" placeholder="ค้นหา ชื่อ / รหัส / ยี่ห้อ / รุ่น..." value={search} onChange={e => setSearch(e.target.value)}
                      className="flex-1 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
                      className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="all">ทั้งหมด ({equipment.length})</option>
                      <option value="available">ว่าง ({availableEq})</option>
                      <option value="borrowed">ถูกยืม ({borrowedEq})</option>
                    </select>
                  </div>

                  {/* Bulk action bar */}
                  {selected.size > 0 && (
                    <div className="mb-3 bg-blue-600 text-white rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium">เลือกแล้ว {selected.size} รายการ</span>
                      <div className="flex gap-2">
                        {selectedAvailable.length > 0 && (
                          <button onClick={() => setShowBulkBorrow(true)} className="px-3 py-1.5 bg-white text-blue-700 text-sm font-semibold rounded-lg hover:bg-blue-50 transition">
                            📤 ยืมรวม ({selectedAvailable.length})
                          </button>
                        )}
                        {selectedBorrowed.length > 0 && (
                          <button onClick={() => setShowBulkReturn(true)} className="px-3 py-1.5 bg-white text-green-700 text-sm font-semibold rounded-lg hover:bg-green-50 transition">
                            📥 คืนรวม ({selectedBorrowed.length})
                          </button>
                        )}
                        <button onClick={() => setSelected(new Set())} className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-400 transition">✕</button>
                      </div>
                    </div>
                  )}

                  {/* Table */}
                  <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
                    <table className="w-full text-sm min-w-[900px]">
                      <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                        <tr>
                          <th className="px-3 py-3 w-8">
                            <input type="checkbox" className="w-4 h-4 rounded text-blue-600"
                              checked={filtered.length > 0 && filtered.every(eq => selected.has(eq.id))}
                              onChange={() => toggleSelectAll(filtered.map(eq => eq.id))} />
                          </th>
                          <th className="px-4 py-3 text-left">รหัสสินทรัพย์</th>
                          <th className="px-4 py-3 text-left">รายละเอียด</th>
                          <th className="px-4 py-3 text-left">ยี่ห้อ/รุ่น</th>
                          <th className="px-4 py-3 text-left">หมายเลขเครื่อง</th>
                          <th className="px-4 py-3 text-left">สถานะ</th>
                          <th className="px-4 py-3 text-left">ผู้ยืม</th>
                          <th className="px-4 py-3 text-center">การจัดการ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filtered.map(eq => {
                          const active = eq.borrowRecords[0]
                          const overdue = active && !active.noDueDate && active.dueDate && new Date(active.dueDate) < new Date()
                          return (
                            <tr id={`eq-row-${eq.id}`} key={eq.id} onClick={e => { if ((e.target as HTMLElement).closest('button,a')) return; toggleSelect(eq.id) }} className={`cursor-pointer hover:bg-gray-50 transition ${selected.has(eq.id) ? 'bg-blue-50' : ''} ${highlightId === eq.id ? 'bg-yellow-100 ring-2 ring-yellow-400 ring-inset animate-pulse' : ''} ${overdue ? 'border-l-2 border-red-400' : ''}`}>
                              <td className="px-3 py-3">
                                <input type="checkbox" className="w-4 h-4 rounded text-blue-600 pointer-events-none" checked={selected.has(eq.id)} readOnly />
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-gray-500">{eq.assetCode ?? '-'}</td>
                              <td className="px-4 py-3">
                                <div className="font-medium text-gray-800">{eq.name}</div>
                                {eq.description && <div className="text-xs text-gray-400">{eq.description}</div>}
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-500">
                                {eq.brand && <div>{eq.brand}</div>}
                                {eq.model && <div className="text-gray-400">{eq.model}</div>}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-gray-500">{eq.serialNumber ?? '-'}</td>
                              <td className="px-4 py-3">
                                {eq.status === 'available' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full font-medium bg-green-100 text-green-700 ring-1 ring-green-200 whitespace-nowrap">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0"></span>ว่าง
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full font-medium bg-red-100 text-red-700 ring-1 ring-red-200 whitespace-nowrap">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"></span>ถูกยืม
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-600">
                                {active ? (
                                  <div>
                                    <div className="font-medium">{active.borrowerName}</div>
                                    {active.borrowerPhone && <div className="text-gray-400">{active.borrowerPhone}</div>}
                                    <div className={overdue ? 'text-red-500 font-semibold' : 'text-orange-500'}>
                                      {overdue ? '⚠️ ' : ''}คืน: {active.noDueDate ? 'ไม่กำหนด' : active.dueDate ? new Date(active.dueDate).toLocaleDateString('th-TH') : '-'}
                                    </div>
                                  </div>
                                ) : '-'}
                              </td>
                              <td className="px-2 py-3 w-32">
                                <div className="flex flex-col items-stretch gap-1">
                                  {eq.status === 'available' ? (
                                    <button onClick={() => setBorrowEquipment(eq)} className="px-3 py-1.5 text-xs font-semibold bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-center">📤 ยืม</button>
                                  ) : (
                                    <button onClick={() => active && setReturnRecord({ ...active, equipment: eq })} className="px-3 py-1.5 text-xs font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 transition text-center">📥 คืน</button>
                                  )}
                                  <div className="flex gap-1 justify-center">
                                    <button onClick={() => setEditEquipment(eq)} className="px-2 py-1 text-xs text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 rounded transition" title="แก้ไข">✏️</button>
                                    <button onClick={() => setQrEquipment(eq)} className="px-2 py-1 text-xs text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition" title="QR Code">🔲</button>
                                    <button onClick={() => deleteEquipment(eq.id)} className="px-2 py-1 text-xs text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition" title="ลบ">🗑</button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                        {filtered.length === 0 && (
                          <tr><td colSpan={8} className="text-center py-12 text-gray-400">
                            {equipment.length === 0 ? 'ยังไม่มีครุภัณฑ์' : 'ไม่พบที่ตรงกับการค้นหา'}
                          </td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {tab === 'history' && (
                <>
                <div ref={historyTopRef} />
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="ค้นหา ชื่อผู้ยืม / รหัสพนักงาน / ชื่อครุภัณฑ์..."
                    value={historySearch}
                    onChange={e => setHistorySearch(e.target.value)}
                    className="flex-1 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                  {historySearch && (
                    <button onClick={() => setHistorySearch('')} className="px-3 py-2 text-sm text-gray-400 hover:text-gray-600 bg-white border border-gray-200 rounded-lg">✕</button>
                  )}
                </div>
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">ครุภัณฑ์</th>
                        <th className="px-4 py-3 text-left">ผู้ยืม</th>
                        <th className="px-4 py-3 text-left">รหัสพนักงาน</th>
                        <th className="px-4 py-3 text-left">วันยืม</th>
                        <th className="px-4 py-3 text-left">กำหนดคืน</th>
                        <th className="px-4 py-3 text-left">วันคืน</th>
                        <th className="px-4 py-3 text-left">หมายเหตุ</th>
                        <th className="px-4 py-3 text-left">สถานะ</th>
                        <th className="px-4 py-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {history.filter(r => {
                        if (!historySearch) return true
                        const q = historySearch.toLowerCase()
                        return [r.borrowerName, r.employeeId, r.equipment?.name, r.equipment?.assetCode, r.borrowerPhone, r.borrowerEmail].some(v => v?.toLowerCase().includes(q))
                      }).map(r => {
                        const overdue = r.status === 'borrowed' && !r.noDueDate && r.dueDate && new Date(r.dueDate) < new Date()
                        return (
                          <tr key={r.id} className={`hover:bg-gray-50 ${overdue ? 'bg-red-50/40' : ''}`}>
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-800">{r.equipment?.name}</div>
                              {r.equipment?.assetCode && <div className="text-xs text-gray-400 font-mono">{r.equipment.assetCode}</div>}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium">{r.borrowerName}</div>
                              {r.borrowerEmail && <div className="text-xs text-gray-400">{r.borrowerEmail}</div>}
                              {r.borrowerPhone && <div className="text-xs text-gray-400">{r.borrowerPhone}</div>}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500">{r.employeeId ?? '-'}</td>
                            <td className="px-4 py-3 text-xs text-gray-500">{new Date(r.borrowDate).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}</td>
                            <td className="px-4 py-3 text-xs">
                              {r.noDueDate ? <span className="text-gray-400">ไม่กำหนด</span> : r.dueDate ? (
                                <span className={overdue ? 'text-red-600 font-semibold' : 'text-gray-500'}>
                                  {new Date(r.dueDate).toLocaleDateString('th-TH')}{overdue && ' ⚠️'}
                                </span>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500">{r.returnDate ? new Date(r.returnDate).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '-'}</td>
                            <td className="px-4 py-3 text-xs text-gray-500 max-w-[120px] truncate" title={r.notes ?? ''}>{r.notes ?? '-'}</td>
                            <td className="px-4 py-3">
                              {r.status === 'borrowed' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full font-medium bg-orange-100 text-orange-700 ring-1 ring-orange-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>ยืมอยู่
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-full font-medium bg-green-100 text-green-700 ring-1 ring-green-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>คืนแล้ว
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {r.status === 'borrowed' && (
                                <button onClick={() => setReturnRecord(r)} className="px-3 py-1.5 text-xs font-semibold bg-red-500 text-white rounded-lg hover:bg-red-600 transition whitespace-nowrap">📥 คืน</button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                      {history.length === 0 && (
                        <tr><td colSpan={9} className="text-center py-8 text-gray-400">ยังไม่มีประวัติ</td></tr>
                      )}
                      {history.length > 0 && historySearch && !history.some(r => [r.borrowerName, r.employeeId, r.equipment?.name, r.equipment?.assetCode, r.borrowerPhone, r.borrowerEmail].some(v => v?.toLowerCase().includes(historySearch.toLowerCase()))) && (
                        <tr><td colSpan={9} className="text-center py-8 text-gray-400">ไม่พบรายการที่ตรงกับ &ldquo;{historySearch}&rdquo;</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                </>

              )}
            </>
          ) : (
            <div className="text-center py-20 text-gray-400">
              <div className="text-5xl mb-4">📦</div>
              <p>เลือกชุดครุภัณฑ์ หรือกด + เพื่อสร้างชุดใหม่</p>
            </div>
          )}
        </main>
      </div>

      {/* Add Set Modal */}
      {showAddSet && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">สร้างชุดครุภัณฑ์ใหม่</h3>
              <button onClick={() => setShowAddSet(false)} className="text-gray-400 text-xl">&times;</button>
            </div>
            <div className="p-4 space-y-3">
              <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="ชื่อชุดครุภัณฑ์ *" value={newSetName} onChange={e => setNewSetName(e.target.value)} />
              <input className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="รายละเอียด" value={newSetDesc} onChange={e => setNewSetDesc(e.target.value)} />
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowAddSet(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">ยกเลิก</button>
                <button onClick={createSet} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">สร้าง</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddEq && activeSetId && (
        <AddEquipmentModal setId={activeSetId} onClose={() => setShowAddEq(false)}
          onDone={async () => { setShowAddEq(false); await fetchEquipment(activeSetId!); await fetchSets() }} />
      )}
      {editEquipment && (
        <EditEquipmentModal equipment={editEquipment} onClose={() => setEditEquipment(null)}
          onDone={async () => { setEditEquipment(null); if (activeSetId) await fetchEquipment(activeSetId) }} />
      )}
      {borrowEquipment && (
        <BorrowModal equipment={borrowEquipment} onClose={() => setBorrowEquipment(null)} onSuccess={afterBorrow} />
      )}
      {returnRecord && returnRecord.equipment && (
        <ReturnNoteModal
          recordId={returnRecord.id}
          equipmentName={returnRecord.equipment.name}
          borrowerName={returnRecord.borrowerName}
          onClose={() => setReturnRecord(null)}
          onDone={afterReturn}
        />
      )}
      {qrEquipment && (
        <QRModal equipment={qrEquipment} baseUrl={base} onClose={() => setQrEquipment(null)} />
      )}
      {showImport && activeSetId && (
        <ImportModal setId={activeSetId} onClose={() => setShowImport(false)}
          onDone={async () => { setShowImport(false); await fetchEquipment(activeSetId!); await fetchSets() }} />
      )}
      {showBulkBorrow && (
        <BulkBorrowModal items={selectedAvailable} onClose={() => setShowBulkBorrow(false)} onSuccess={afterBulk} />
      )}
      {showBulkReturn && (
        <BulkReturnModal items={selectedBorrowed} onClose={() => setShowBulkReturn(false)} onSuccess={afterBulk} />
      )}
      {showChangePass && <ChangePasswordModal onClose={() => setShowChangePass(false)} />}
      {showImportHistory && (
        <ImportHistoryModal onClose={() => setShowImportHistory(false)} onDone={async () => {
          setShowImportHistory(false)
          if (activeSetId) { await fetchEquipment(activeSetId); await fetchHistory(activeSetId) }
        }} />
      )}
      {showPrintQR && activeSet && (
        <PrintQRModal items={filtered} setName={activeSet.name} onClose={() => setShowPrintQR(false)} />
      )}
    </div>
  )
}
