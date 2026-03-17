import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import {
  ShoppingBag, Clock, Banknote, CreditCard, Smartphone,
  ChevronDown, ChevronUp, Plus, Minus, X, IndianRupee,
  Pencil, Check, AlertCircle, User, Phone
} from 'lucide-react'

/* ─── helpers ─────────────────────────────────────────────────────── */
const fmtAmt    = n => `₹${Number(n || 0).toFixed(2)}`
const fmtTime   = d => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
const fmtDate   = d => new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })

const PAY_ICON  = { cash: Banknote, card: CreditCard, upi: Smartphone }
const PAY_COLOR = { cash: '#10b981', card: '#6366f1', upi: '#f59e0b' }

const STATUS_STYLE = {
  active:  { bg: 'rgba(255,107,53,0.1)',  color: '#ff6b35', label: 'Unpaid' },
  partial: { bg: 'rgba(245,158,11,0.1)',  color: '#f59e0b', label: 'Partial' },
  paid:    { bg: 'rgba(16,185,129,0.1)',  color: '#10b981', label: 'Paid' },
}

/* ─── Payment Modal ────────────────────────────────────────────────── */
function PaymentModal({ order, onClose, onPaid }) {
  const [amount, setAmount]   = useState(order.amount_due?.toFixed(2) ?? '')
  const [mode, setMode]       = useState('Cash')
  const [loading, setLoading] = useState(false)
  const [err, setErr]         = useState('')

  const handlePay = async () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) { setErr('Enter a valid amount'); return }
    if (amt > order.amount_due) { setErr(`Max payable is ₹${order.amount_due?.toFixed(2)}`); return }
    setLoading(true); setErr('')
    try {
      const res = await api.post(`/orders/${order.id}/payment`, { amount: amt, mode: mode.toLowerCase() })
      onPaid(res.data)
    } catch (e) {
      setErr(e.response?.data?.error || 'Payment failed')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:200, padding:16 }}>
      <div className="card animate-in" style={{ width:'100%', maxWidth:400, padding:0, overflow:'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 22px', borderBottom:'1px solid var(--border)' }}>
          <div>
            <h3 style={{ fontWeight:700, color:'var(--text)', fontSize:'0.95rem' }}>Collect Payment</h3>
            <p style={{ color:'var(--text-muted)', fontSize:'0.72rem', marginTop:2 }}>
              #{order.id?.slice(-8).toUpperCase()}
              {order.table_no && ` · Table ${order.table_no}`}
              {order.room_no && ` · Room ${order.room_no}`}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost" style={{ padding:'6px 8px', gap:0 }}><X size={16}/></button>
        </div>

        <div style={{ padding:'20px 22px', display:'flex', flexDirection:'column', gap:16 }}>
          {/* Due summary */}
          <div style={{ background:'var(--bg-hover)', borderRadius:12, padding:'14px 18px', display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, textAlign:'center' }}>
            {[
              { label:'Order Total', val: fmtAmt(order.total) },
              { label:'Paid So Far', val: fmtAmt(order.amount_paid), color:'#10b981' },
              { label:'Amount Due',  val: fmtAmt(order.amount_due), color:'#ff6b35' },
            ].map(({ label, val, color }) => (
              <div key={label}>
                <p style={{ color:'var(--text-muted)', fontSize:'0.68rem', marginBottom:4 }}>{label}</p>
                <p style={{ fontWeight:800, fontSize:'0.95rem', color: color || 'var(--text)' }}>{val}</p>
              </div>
            ))}
          </div>

          <div>
            <label className="label">Amount to collect (₹)</label>
            <input type="number" min="0.01" step="0.01" max={order.amount_due}
              value={amount} onChange={e => setAmount(e.target.value)}
              className="input-base" autoFocus />
            <button onClick={() => setAmount(order.amount_due?.toFixed(2))}
              style={{ background:'none', border:'none', cursor:'pointer', fontFamily:'inherit', color:'#ff6b35', fontSize:'0.72rem', fontWeight:600, marginTop:5 }}>
              Pay full due ({fmtAmt(order.amount_due)})
            </button>
          </div>

          <div>
            <label className="label">Payment mode</label>
            <div style={{ display:'flex', gap:8 }}>
              {['Cash','Card','UPI'].map(m => (
                <button key={m} onClick={() => setMode(m)} style={{
                  flex:1, padding:'9px 4px', borderRadius:10, border:'1.5px solid', fontFamily:'inherit', cursor:'pointer', fontSize:'0.78rem', fontWeight:600, transition:'all 0.12s',
                  background: mode===m ? 'rgba(255,107,53,0.1)' : 'var(--bg-input)',
                  borderColor: mode===m ? 'rgba(255,107,53,0.5)' : 'var(--border)',
                  color: mode===m ? '#ff6b35' : 'var(--text-sub)',
                }}>{m}</button>
              ))}
            </div>
          </div>

          {err && <p style={{ color:'#ef4444', fontSize:'0.8rem', display:'flex', alignItems:'center', gap:5 }}><AlertCircle size={13}/>{err}</p>}

          <div style={{ display:'flex', gap:10 }}>
            <button onClick={onClose} className="btn-ghost" style={{ flex:1 }}>Cancel</button>
            <button onClick={handlePay} disabled={loading} className="btn-primary" style={{ flex:2 }}>
              {loading
                ? <span className="spin" style={{ width:14, height:14, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', display:'inline-block' }}/>
                : <IndianRupee size={15}/>}
              {loading ? 'Processing…' : 'Confirm Payment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Edit Order Modal ─────────────────────────────────────────────── */
function EditOrderModal({ order, menuItems, onClose, onSaved }) {
  const [cart, setCart]       = useState(() =>
    (order.items || []).map(i => ({ id: i.menu_item_id || i.id, name: i.name, price: i.price, qty: i.quantity }))
  )
  const [taxRate, setTaxRate] = useState(order.tax_rate || 5)
  const [discount, setDiscount] = useState(order.discount || 0)
  const [saving, setSaving]   = useState(false)

  const addItem = (item) => setCart(prev => {
    const ex = prev.find(c => c.id === item.id)
    if (ex) return prev.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c)
    return [...prev, { id: item.id, name: item.name, price: item.price, qty: 1 }]
  })

  const updateQty = (id, d) => setCart(prev =>
    prev.map(c => c.id === id ? { ...c, qty: Math.max(0, c.qty + d) } : c).filter(c => c.qty > 0)
  )

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0)
  const tax      = subtotal * (parseFloat(taxRate) || 0) / 100
  const total    = subtotal + tax - (parseFloat(discount) || 0)

  const handleSave = async () => {
    if (!cart.length) return
    setSaving(true)
    try {
      const res = await api.put(`/orders/${order.id}`, {
        items: cart.map(c => ({ menu_item_id: c.id, quantity: c.qty })),
        tax_rate: parseFloat(taxRate) || 5,
        discount: parseFloat(discount) || 0,
      })
      onSaved(res.data)
    } catch (e) {
      alert(e.response?.data?.error || 'Save failed')
    } finally { setSaving(false) }
  }

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:200, padding:16 }}>
      <div className="card animate-in" style={{ width:'100%', maxWidth:680, padding:0, overflow:'hidden', maxHeight:'90vh', display:'flex', flexDirection:'column' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 22px', borderBottom:'1px solid var(--border)', flexShrink:0 }}>
          <div>
            <h3 style={{ fontWeight:700, color:'var(--text)', fontSize:'0.95rem' }}>Edit Order</h3>
            <p style={{ color:'var(--text-muted)', fontSize:'0.72rem', marginTop:2 }}>#{order.id?.slice(-8).toUpperCase()}</p>
          </div>
          <button onClick={onClose} className="btn-ghost" style={{ padding:'6px 8px', gap:0 }}><X size={16}/></button>
        </div>

        <div style={{ display:'flex', flex:1, overflow:'hidden' }}>
          {/* Menu items left panel */}
          <div style={{ flex:1, overflowY:'auto', padding:'16px', borderRight:'1px solid var(--border)' }}>
            <p style={{ color:'var(--text-muted)', fontSize:'0.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:12 }}>Add Items</p>
            {Object.entries(menuItems.reduce((acc,i) => { (acc[i.category]=acc[i.category]||[]).push(i); return acc }, {})).map(([cat, items]) => (
              <div key={cat} style={{ marginBottom:16 }}>
                <p style={{ color:'var(--text-muted)', fontSize:'0.68rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:8 }}>{cat}</p>
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  {items.map(item => (
                    <div key={item.id} onClick={() => addItem(item)} style={{
                      display:'flex', justifyContent:'space-between', alignItems:'center',
                      padding:'8px 12px', borderRadius:8, cursor:'pointer', transition:'background 0.12s',
                      background: cart.find(c=>c.id===item.id) ? 'rgba(255,107,53,0.06)' : 'var(--bg-hover)',
                    }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(255,107,53,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background=cart.find(c=>c.id===item.id)?'rgba(255,107,53,0.06)':'var(--bg-hover)'}
                    >
                      <span style={{ fontSize:'0.8rem', color:'var(--text)', fontWeight:500 }}>{item.name}</span>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <span style={{ color:'#ff6b35', fontWeight:700, fontSize:'0.82rem' }}>₹{item.price}</span>
                        <Plus size={14} color="var(--text-muted)"/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Cart right panel */}
          <div style={{ width:260, display:'flex', flexDirection:'column', flexShrink:0 }}>
            <div style={{ flex:1, overflowY:'auto', padding:'16px' }}>
              <p style={{ color:'var(--text-muted)', fontSize:'0.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:12 }}>Current Items</p>
              {cart.map(c => (
                <div key={c.id} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:8, padding:'8px 10px', background:'var(--bg-hover)', borderRadius:9 }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontSize:'0.78rem', fontWeight:600, color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.name}</p>
                    <p style={{ color:'var(--text-muted)', fontSize:'0.68rem' }}>₹{(c.price*c.qty).toFixed(2)}</p>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:3, flexShrink:0 }}>
                    <button onClick={()=>updateQty(c.id,-1)} style={{ width:22, height:22, borderRadius:5, border:'1.5px solid var(--border)', background:'var(--bg-card)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><Minus size={10}/></button>
                    <span style={{ width:18, textAlign:'center', fontWeight:700, fontSize:'0.8rem', color:'var(--text)' }}>{c.qty}</span>
                    <button onClick={()=>updateQty(c.id,1)} style={{ width:22, height:22, borderRadius:5, border:'1.5px solid var(--border)', background:'var(--bg-card)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><Plus size={10}/></button>
                  </div>
                </div>
              ))}
              {!cart.length && <p style={{ color:'var(--text-muted)', fontSize:'0.78rem', textAlign:'center', marginTop:20 }}>No items</p>}
            </div>

            <div style={{ padding:'14px 16px', borderTop:'1px solid var(--border)', display:'flex', flexDirection:'column', gap:8 }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.78rem', color:'var(--text-sub)' }}>
                <span>Subtotal</span><span style={{ fontWeight:600, color:'var(--text)' }}>₹{subtotal.toFixed(2)}</span>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:'0.78rem', color:'var(--text-sub)' }}>
                <span>Tax %</span>
                <input type="number" min="0" value={taxRate} onChange={e=>setTaxRate(e.target.value)}
                  style={{ width:40, background:'var(--bg-input)', border:'1.5px solid var(--border)', borderRadius:6, padding:'2px 4px', textAlign:'center', color:'var(--text)', fontSize:'0.72rem', fontFamily:'inherit', outline:'none' }} />
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:'0.78rem', color:'var(--text-sub)' }}>
                <span>Discount ₹</span>
                <input type="number" min="0" value={discount} onChange={e=>setDiscount(e.target.value)}
                  style={{ width:55, background:'var(--bg-input)', border:'1.5px solid var(--border)', borderRadius:6, padding:'2px 6px', textAlign:'right', color:'var(--text)', fontSize:'0.72rem', fontFamily:'inherit', outline:'none' }} />
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', paddingTop:8, borderTop:'1px solid var(--border-soft)', fontWeight:800, fontSize:'0.9rem' }}>
                <span style={{ color:'var(--text)' }}>New Total</span>
                <span style={{ color:'#ff6b35' }}>₹{total.toFixed(2)}</span>
              </div>
              <button onClick={handleSave} disabled={!cart.length||saving} className="btn-primary" style={{ marginTop:4 }}>
                {saving ? <span className="spin" style={{ width:13, height:13, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', display:'inline-block' }}/> : <Check size={14}/>}
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Order Card ───────────────────────────────────────────────────── */
function OrderCard({ order: initial, menuItems, onUpdate }) {
  const [order, setOrder]       = useState(initial)
  const [open, setOpen]         = useState(false)
  const [showPay, setShowPay]   = useState(false)
  const [showEdit, setShowEdit] = useState(false)

  const st   = STATUS_STYLE[order.status] || STATUS_STYLE.active
  const due  = order.amount_due || 0
  const paid = order.amount_paid || 0
  const pct  = order.total > 0 ? Math.min(100, (paid / order.total) * 100) : 0

  const handlePaid = (updated) => { setOrder(updated); setShowPay(false); onUpdate(updated) }
  const handleSaved = (updated) => { setOrder(updated); setShowEdit(false) }

  return (
    <>
      <div style={{
        background:'var(--bg-card)', border:`1.5px solid ${open ? 'rgba(255,107,53,0.3)' : 'var(--border)'}`,
        borderRadius:16, overflow:'hidden', boxShadow:'var(--shadow-sm)', transition:'all 0.15s',
      }}>
        {/* Card header */}
        <button onClick={() => setOpen(p=>!p)} style={{
          width:'100%', display:'flex', alignItems:'center', gap:14,
          padding:'16px 20px', background:'none', border:'none', cursor:'pointer', fontFamily:'inherit', textAlign:'left',
        }}>
          <div style={{ width:40, height:40, borderRadius:12, background: `${st.color}18`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <ShoppingBag size={18} color={st.color}/>
          </div>

          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
              <p style={{ fontWeight:700, color:'var(--text)', fontSize:'0.875rem' }}>
                #{order.id?.slice(-8).toUpperCase()}
              </p>
              <span className="badge" style={{ background:st.bg, color:st.color, borderColor:`${st.color}30` }}>{st.label}</span>
            </div>
            <p style={{ color:'var(--text-muted)', fontSize:'0.72rem' }}>
              {fmtDate(order.created_at)} {fmtTime(order.created_at)}
              {order.table_no && ` · Table ${order.table_no}`}
              {order.room_no  && ` · Room ${order.room_no}`}
              {order.customer_name && ` · ${order.customer_name}`}
            </p>
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:20, flexShrink:0 }}>
            <div style={{ textAlign:'right' }}>
              <p style={{ fontWeight:800, color:'#ff6b35', fontSize:'0.95rem' }}>{fmtAmt(order.total)}</p>
              {order.status !== 'paid' && <p style={{ color:'var(--text-muted)', fontSize:'0.68rem', marginTop:2 }}>Due: {fmtAmt(due)}</p>}
            </div>
            {order.status !== 'paid' && (
              <button onClick={e => { e.stopPropagation(); setShowPay(true) }}
                className="btn-primary" style={{ padding:'8px 14px', fontSize:'0.78rem' }}>
                <IndianRupee size={13}/> Pay
              </button>
            )}
            {open ? <ChevronUp size={16} color="var(--text-muted)"/> : <ChevronDown size={16} color="var(--text-muted)"/>}
          </div>
        </button>

        {/* Progress bar */}
        {order.status !== 'paid' && (
          <div style={{ height:3, background:'var(--border)', margin:'0 20px 0' }}>
            <div style={{ height:'100%', width:`${pct}%`, background:'linear-gradient(90deg,#ff6b35,#e63946)', borderRadius:99, transition:'width 0.5s' }}/>
          </div>
        )}

        {/* Expanded detail */}
        {open && (
          <div style={{ borderTop:'1px solid var(--border-soft)', padding:'16px 20px' }}>
            <div style={{ display:'grid', gridTemplateColumns:'3fr 2fr', gap:20 }}>

              {/* Items */}
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                  <p style={{ color:'var(--text-muted)', fontSize:'0.7rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em' }}>Items</p>
                  {order.status !== 'paid' && (
                    <button onClick={()=>setShowEdit(true)} className="btn-ghost" style={{ padding:'4px 10px', fontSize:'0.72rem', gap:4 }}>
                      <Pencil size={11}/> Edit Order
                    </button>
                  )}
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  {order.items?.map((item, i) => (
                    <div key={i} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.82rem' }}>
                      <span style={{ color:'var(--text)' }}>
                        <span style={{ background:'var(--bg-hover)', borderRadius:5, padding:'1px 7px', fontWeight:700, marginRight:8, fontSize:'0.72rem' }}>{item.quantity}×</span>
                        {item.name}
                      </span>
                      <span style={{ fontWeight:600, color:'var(--text)' }}>{fmtAmt(item.subtotal)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop:'1px solid var(--border-soft)', marginTop:10, paddingTop:10, display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:6 }}>
                  {[
                    { label:'Subtotal', val:fmtAmt(order.subtotal) },
                    { label:`Tax ${order.tax_rate}%`, val:fmtAmt(order.tax) },
                    { label:'Discount', val:`-₹${(order.discount||0).toFixed(2)}` },
                  ].map(({ label, val }) => (
                    <div key={label} style={{ textAlign:'center' }}>
                      <p style={{ color:'var(--text-muted)', fontSize:'0.65rem' }}>{label}</p>
                      <p style={{ fontWeight:600, color:'var(--text)', fontSize:'0.8rem' }}>{val}</p>
                    </div>
                  ))}
                </div>
                {/* Customer info */}
                {(order.customer_name || order.customer_phone) && (
                  <div style={{ marginTop:10, padding:'8px 12px', background:'var(--bg-hover)', borderRadius:9, display:'flex', gap:12 }}>
                    {order.customer_name && <span style={{ fontSize:'0.75rem', color:'var(--text-sub)', display:'flex', alignItems:'center', gap:5 }}><User size={12}/>{order.customer_name}</span>}
                    {order.customer_phone && <span style={{ fontSize:'0.75rem', color:'var(--text-sub)', display:'flex', alignItems:'center', gap:5 }}><Phone size={12}/>{order.customer_phone}</span>}
                  </div>
                )}
              </div>

              {/* Payment history */}
              <div>
                <p style={{ color:'var(--text-muted)', fontSize:'0.7rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:10 }}>Payment History</p>
                {!order.payments?.length ? (
                  <p style={{ color:'var(--text-muted)', fontSize:'0.78rem' }}>No payments yet</p>
                ) : (
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {order.payments.map((p, i) => {
                      const PayIcon = PAY_ICON[p.mode] || Banknote
                      const col = PAY_COLOR[p.mode] || '#10b981'
                      return (
                        <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', background:'var(--bg-hover)', borderRadius:8 }}>
                          <div style={{ width:26, height:26, borderRadius:8, background:`${col}15`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            <PayIcon size={13} color={col}/>
                          </div>
                          <div style={{ flex:1 }}>
                            <p style={{ fontSize:'0.78rem', fontWeight:700, color:'var(--text)' }}>{fmtAmt(p.amount)}</p>
                            <p style={{ fontSize:'0.65rem', color:'var(--text-muted)' }}>{fmtDate(p.created_at)} {fmtTime(p.created_at)}</p>
                          </div>
                          <span style={{ fontSize:'0.7rem', fontWeight:600, color:col, textTransform:'uppercase' }}>{p.mode}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
                {order.status !== 'paid' && (
                  <button onClick={()=>setShowPay(true)} className="btn-primary" style={{ marginTop:12, width:'100%', padding:'9px 14px', fontSize:'0.78rem' }}>
                    <IndianRupee size={13}/> Add Payment
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showPay  && <PaymentModal order={order} onClose={()=>setShowPay(false)} onPaid={handlePaid}/>}
      {showEdit && <EditOrderModal order={order} menuItems={menuItems} onClose={()=>setShowEdit(false)} onSaved={handleSaved}/>}
    </>
  )
}

/* ─── Main Page ─────────────────────────────────────────────────────── */
export default function ActiveOrders() {
  const [orders, setOrders]     = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [loading, setLoading]   = useState(true)
  const navigate = useNavigate()

  const load = useCallback(async () => {
    const [ores, mres] = await Promise.all([api.get('/orders/active'), api.get('/menu')])
    setOrders(ores.data)
    setMenuItems(mres.data.filter(i => i.available))
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 30000) // auto-refresh every 30s
    return () => clearInterval(t)
  }, [load])

  const handleUpdate = (updated) => {
    setOrders(prev => {
      if (updated.status === 'paid') return prev.filter(o => o.id !== updated.id)
      return prev.map(o => o.id === updated.id ? updated : o)
    })
  }

  const totalDue     = orders.reduce((s, o) => s + (o.amount_due || 0), 0)
  const partialCount = orders.filter(o => o.status === 'partial').length

  return (
    <div style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <h1 style={{ fontSize:'1.75rem', fontWeight:800, color:'var(--text)', letterSpacing:'-0.03em' }}>Active Orders</h1>
          <p style={{ color:'var(--text-muted)', fontSize:'0.875rem', marginTop:6 }}>
            {loading ? 'Loading…' : `${orders.length} open order${orders.length !== 1 ? 's' : ''} · ₹${totalDue.toFixed(2)} total due`}
            {partialCount > 0 && ` · ${partialCount} partially paid`}
          </p>
        </div>
        <button onClick={() => navigate('/billing')} className="btn-primary">
          <Plus size={15}/> New Order
        </button>
      </div>

      {/* Summary bar */}
      {orders.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16, marginBottom:24 }}>
          {[
            { label:'Open Orders', val: orders.filter(o=>o.status==='active').length, color:'#ff6b35', bg:'rgba(255,107,53,0.1)' },
            { label:'Partially Paid', val: orders.filter(o=>o.status==='partial').length, color:'#f59e0b', bg:'rgba(245,158,11,0.1)' },
            { label:'Total Due', val: `₹${totalDue.toFixed(2)}`, color:'#ef4444', bg:'rgba(239,68,68,0.1)' },
          ].map(({ label, val, color, bg }) => (
            <div key={label} className="card" style={{ padding:'16px 20px', display:'flex', alignItems:'center', gap:14 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <Clock size={16} color={color}/>
              </div>
              <div>
                <p style={{ color:'var(--text-muted)', fontSize:'0.72rem', fontWeight:500 }}>{label}</p>
                <p style={{ fontWeight:800, fontSize:'1.1rem', color, letterSpacing:'-0.02em' }}>{val}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Orders */}
      {loading ? (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:200, gap:10, color:'var(--text-muted)' }}>
          <span className="spin" style={{ width:20, height:20, border:'2px solid var(--border)', borderTopColor:'#ff6b35', borderRadius:'50%', display:'inline-block' }}/>
          Loading active orders…
        </div>
      ) : orders.length === 0 ? (
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:220, color:'var(--text-muted)', gap:12, background:'var(--bg-card)', borderRadius:16, border:'1.5px dashed var(--border)' }}>
          <Clock size={36} style={{ opacity:0.25 }}/>
          <p style={{ fontSize:'0.9rem', fontWeight:600 }}>No active orders</p>
          <p style={{ fontSize:'0.78rem' }}>All orders have been settled, or create a new one</p>
          <button onClick={() => navigate('/billing')} className="btn-primary" style={{ marginTop:4 }}>
            <Plus size={14}/> Create Order
          </button>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {orders.map(order => (
            <OrderCard key={order.id} order={order} menuItems={menuItems} onUpdate={handleUpdate}/>
          ))}
        </div>
      )}
    </div>
  )
}
