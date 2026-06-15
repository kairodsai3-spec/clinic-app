'use client'
export const dynamic = 'force-dynamic'
import { useEffect, useState, useCallback } from 'react'
import { supabase, Customer } from '@/lib/supabase'

const fm = (v: number) => v ? v.toLocaleString('th-TH') + '฿' : '-'
const fd = (d: string) => d ? new Date(d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' }) : '-'
const ini = (n: string) => n ? n.trim()[0].toUpperCase() : '?'

const EMPTY: Omit<Customer, 'id' | 'created_at'> = {
  name: '', last: '', phone: '', cardid: '', courses: [],
  total: 0, paid: 0, note: '', appt: '', lastvisit: ''
}

export default function Home() {
  const [data, setData] = useState<Customer[]>([])
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<Customer | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ ...EMPTY, courses: '' as unknown as string })
  const [editId, setEditId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data: rows } = await supabase.from('customers').select('*').order('created_at', { ascending: false })
    setData(rows || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = data.filter(c =>
    (c.name + ' ' + c.last + ' ' + c.phone + ' ' + c.cardid).toLowerCase().includes(q.toLowerCase())
  )
  const list = tab === 'no' ? filtered.filter(c => !c.appt) : tab === 'yes' ? filtered.filter(c => !!c.appt) : filtered

  const openAdd = () => {
    setEditId(null)
    setForm({ ...EMPTY, courses: '' } as any)
    setShowForm(true)
  }

  const openEdit = (c: Customer) => {
    setView(null)
    setEditId(c.id)
    setForm({ ...c, courses: (c.courses || []).join(', ') } as any)
    setShowForm(true)
  }

  const save = async () => {
    if (!form.name.trim()) return alert('กรุณากรอกชื่อ')
    setSaving(true)
    const payload = {
      ...form,
      courses: typeof form.courses === 'string'
        ? (form.courses as string).split(',').map((s: string) => s.trim()).filter(Boolean)
        : form.courses,
      total: Number(form.total) || 0,
      paid: Number(form.paid) || 0,
    }
    if (editId) {
      await supabase.from('customers').update(payload).eq('id', editId)
    } else {
      await supabase.from('customers').insert({ ...payload, appt: '', lastvisit: '' })
    }
    setSaving(false)
    setShowForm(false)
    load()
  }

  const setAppt = async (c: Customer) => {
    const v = prompt('วันนัดหมาย:\n(เช่น 20 มิ.ย. 14:00)', c.appt || '')
    if (v === null) return
    await supabase.from('customers').update({ appt: v.trim() }).eq('id', c.id)
    load()
    if (view?.id === c.id) setView({ ...c, appt: v.trim() })
  }

  const logVisit = async (c: Customer) => {
    if (!confirm(`บันทึกว่า ${c.name} มาใช้บริการวันนี้?`)) return
    const now = new Date().toISOString()
    await supabase.from('customers').update({ lastvisit: now, appt: '' }).eq('id', c.id)
    load()
    if (view) setView({ ...c, lastvisit: now, appt: '' })
  }

  const del = async (c: Customer) => {
    if (!confirm(`ลบข้อมูล ${c.name}?`)) return
    await supabase.from('customers').delete().eq('id', c.id)
    setView(null)
    load()
  }

  const rem = (c: Customer) => (c.total || 0) - (c.paid || 0)

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '1rem', minHeight: '100vh' }}>

      {/* Header */}
      <div style={{ marginBottom: '1rem' }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>💆 คลินิกความงาม</h1>
        <input
          value={q} onChange={e => setQ(e.target.value)}
          placeholder="ค้นหาชื่อ เบอร์ หรือ ID การ์ด..."
          style={{ marginBottom: 8 }}
        />
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6 }}>
          {[['all', 'ทั้งหมด', filtered.length], ['no', 'ยังไม่นัด', filtered.filter(c => !c.appt).length], ['yes', 'นัดแล้ว', filtered.filter(c => !!c.appt).length]].map(([t, label, count]) => (
            <button key={t} onClick={() => setTab(t as string)}
              style={{ flex: 1, padding: '7px 4px', fontSize: 12, borderRadius: 10, border: '1px solid', cursor: 'pointer', fontWeight: tab === t ? 600 : 400, background: tab === t ? '#222' : '#fff', color: tab === t ? '#fff' : '#666', borderColor: tab === t ? '#222' : '#ddd' }}>
              {label} {count}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>กำลังโหลด...</div>
      ) : list.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>ไม่พบลูกค้า</div>
      ) : list.map(c => (
        <div key={c.id} onClick={() => setView(c)}
          style={{ background: '#fff', borderRadius: 14, border: '1px solid #eee', padding: '14px 16px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, flexShrink: 0 }}>
            {ini(c.name)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name} {c.last}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>
              {c.cardid ? `#${c.cardid} · ` : ''}{c.lastvisit ? `มาล่าสุด ${fd(c.lastvisit)}` : c.phone}
            </div>
            {c.total ? <div style={{ fontSize: 11, color: rem(c) > 0 ? '#0F6E56' : '#999' }}>คงเหลือ {fm(rem(c))}</div> : null}
          </div>
          <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 20, flexShrink: 0, background: c.appt ? '#E1F5EE' : '#FCEBEB', color: c.appt ? '#085041' : '#791F1F' }}>
            {c.appt || 'ยังไม่นัด'}
          </span>
        </div>
      ))}

      {/* FAB */}
      <button onClick={openAdd} style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', width: 52, height: 52, borderRadius: '50%', background: '#222', color: '#fff', border: 'none', fontSize: 26, cursor: 'pointer', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>

      {/* Detail Screen */}
      {view && (
        <div style={{ position: 'fixed', inset: 0, background: '#f8f8f8', zIndex: 100, overflowY: 'auto', padding: '1rem' }}>
          <div style={{ maxWidth: 480, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.25rem' }}>
              <button onClick={() => { setView(null); load() }} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer' }}>←</button>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#e8e8e8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 600, flexShrink: 0 }}>{ini(view.name)}</div>
              <div>
                <div style={{ fontSize: 17, fontWeight: 600 }}>{view.name} {view.last}</div>
                <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: '#f0f0f0', color: '#666' }}>{view.cardid ? 'ID: ' + view.cardid : 'ไม่มี ID การ์ด'}</span>
              </div>
            </div>

            {/* Money */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
              {[['วงเงินซื้อ', fm(view.total || 0), '#333'], ['จ่ายแล้ว', fm(view.paid || 0), '#A32D2D'], ['คงเหลือ', fm(rem(view)), '#0F6E56']].map(([l, v, col]) => (
                <div key={l} style={{ background: '#fff', border: '1px solid #eee', borderRadius: 12, padding: '10px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>{l}</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: col }}>{v}</div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              {[
                ['📞 โทร', () => { if (view.phone) window.location.href = 'tel:' + view.phone }],
                [view.appt ? '📅 เปลี่ยนนัด' : '📅 บันทึกนัด', () => setAppt(view)],
                ['✅ บันทึกมาใช้บริการ', () => logVisit(view)],
                ['✏️ แก้ไขข้อมูล', () => openEdit(view)],
              ].map(([label, fn]) => (
                <button key={label as string} onClick={fn as () => void}
                  style={{ padding: 12, borderRadius: 12, border: '1px solid #eee', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                  {label as string}
                </button>
              ))}
            </div>

            {/* Info */}
            <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #eee', padding: '12px 16px', marginBottom: 10 }}>
              {[['เบอร์โทร', view.phone || '-'], ['สถานะนัด', view.appt || 'ยังไม่นัด'], ['มาล่าสุด', fd(view.lastvisit)], ['หมายเหตุ', view.note || '-']].map(([l, v]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: 14, borderBottom: '1px solid #f5f5f5' }}>
                  <span style={{ color: '#888' }}>{l}</span><span style={{ textAlign: 'right', maxWidth: '60%' }}>{v}</span>
                </div>
              ))}
            </div>

            {/* Courses */}
            <div style={{ fontSize: 12, color: '#888', marginBottom: 6 }}>คอร์สที่ซื้อ</div>
            <div style={{ marginBottom: '1rem' }}>
              {(view.courses || []).length ? (view.courses || []).map((cr, i) => (
                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f0f0f0', borderRadius: 8, padding: '5px 10px', fontSize: 13, margin: '0 6px 6px 0' }}>✨ {cr}</span>
              )) : <span style={{ fontSize: 13, color: '#999' }}>ยังไม่มีคอร์ส</span>}
            </div>

            <button onClick={() => del(view)} style={{ width: '100%', background: 'none', border: '1px solid #E24B4A', color: '#A32D2D', padding: 10, borderRadius: 12, fontSize: 14, cursor: 'pointer' }}>
              🗑 ลบลูกค้าคนนี้
            </button>
          </div>
        </div>
      )}

      {/* Add/Edit Drawer */}
      {showForm && (
        <div onClick={e => { if (e.target === e.currentTarget) setShowForm(false) }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: '#fff', borderRadius: '16px 16px 0 0', width: '100%', padding: '1.25rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ width: 40, height: 4, background: '#ddd', borderRadius: 2, margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: '1rem' }}>{editId ? 'แก้ไขข้อมูล' : 'เพิ่มลูกค้าใหม่'}</h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>ชื่อ</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="ชื่อ" /></div>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>นามสกุล</label>
                <input value={form.last} onChange={e => setForm(f => ({ ...f, last: e.target.value }))} placeholder="นามสกุล" /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>เบอร์โทร</label>
                <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="0812345678" type="tel" /></div>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>ID การ์ด</label>
                <input value={form.cardid} onChange={e => setForm(f => ({ ...f, cardid: e.target.value }))} placeholder="เช่น P1845" /></div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>คอร์สที่ซื้อ (คั่นด้วยจุลภาค)</label>
              <input value={form.courses as unknown as string} onChange={e => setForm(f => ({ ...f, courses: e.target.value as any }))} placeholder="เช่น UVF4, Oxygen Cool" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>วงเงินซื้อ (฿)</label>
                <input value={form.total || ''} onChange={e => setForm(f => ({ ...f, total: Number(e.target.value) }))} type="number" placeholder="0" /></div>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>จ่ายแล้ว (฿)</label>
                <input value={form.paid || ''} onChange={e => setForm(f => ({ ...f, paid: Number(e.target.value) }))} type="number" placeholder="0" /></div>
              <div><label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>คงเหลือ (฿)</label>
                <input value={((form.total || 0) - (form.paid || 0)).toLocaleString('th-TH')} readOnly /></div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>หมายเหตุ</label>
              <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="เช่น แพ้นิกเกิล" />
            </div>

            <div style={{ display: 'flex', gap: 8, paddingTop: '1rem', borderTop: '1px solid #f0f0f0' }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: 10, borderRadius: 12, border: '1px solid #ddd', background: 'none', cursor: 'pointer', fontSize: 14 }}>ยกเลิก</button>
              <button onClick={save} disabled={saving} style={{ flex: 1, padding: 10, borderRadius: 12, border: 'none', background: '#222', color: '#fff', cursor: 'pointer', fontSize: 14 }}>
                {saving ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
