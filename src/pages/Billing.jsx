import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { useReactToPrint } from 'react-to-print'
import { Minus, Plus, ShoppingCart, Search, X, Printer, User, Phone, Table, Hotel } from 'lucide-react'
import Receipt from '../components/Receipt'

const PAYMENT_MODES = ['Cash', 'Card', 'UPI']

export default function Billing() {
  const [menuItems, setMenuItems] = useState([])
  const [cart, setCart]           = useState([])
  const [search, setSearch]       = useState('')
  const [tableNo, setTableNo]     = useState('')
  const [roomNo, setRoomNo]       = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [discount, setDiscount]   = useState(0)
  const [taxRate, setTaxRate]     = useState(5)
  const [lastOrder, setLastOrder] = useState(null)
  const [placing, setPlacing]     = useState(false)
  const receiptRef = useRef()

  useEffect(() => {
    api.get('/menu').then(r => setMenuItems(r.data.filter(i => i.available)))
  }, [])

  const addToCart = (item) => setCart(prev => {
    const ex = prev.find(c => c.id === item.id)
    if (ex) return prev.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c)
    return [...prev, { ...item, qty: 1 }]
  })

  const updateQty = (id, d) => setCart(prev =>
    prev.map(c => c.id === id ? { ...c, qty: Math.max(0, c.qty + d) } : c).filter(c => c.qty > 0)
  )

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0)
  const tax      = subtotal * (parseFloat(taxRate) || 0) / 100
  const total    = subtotal + tax - (parseFloat(discount) || 0)

  const handleCreateOrder = async () => {
    if (!cart.length) return
    setPlacing(true)
    try {
      const res = await api.post('/orders', {
        items: cart.map(c => ({ menu_item_id: c.id, quantity: c.qty })),
        discount: parseFloat(discount) || 0,
        tax_rate: parseFloat(taxRate) || 5,
        table_no: tableNo,
        room_no: roomNo,
        customer_name: customerName,
        customer_phone: customerPhone,
      })
      setLastOrder(res.data)
      setCart([]); setDiscount(0); setTableNo(''); setRoomNo(''); setCustomerName(''); setCustomerPhone('')
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to create order')
    } finally { setPlacing(false) }
  }

  const handlePrint = useReactToPrint({ contentRef: receiptRef })

  const grouped = menuItems
    .filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase()))
    .reduce((acc, i) => { (acc[i.category] = acc[i.category] || []).push(i); return acc }, {})

  return (
    <div style={{ display: 'flex', gap: 28, height: 'calc(100vh - 128px)', maxWidth: 1200 }}>

      {/* ── Left: Menu picker ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.03em' }}>New Order</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 6 }}>Tap items to add, then create the order</p>
        </div>

        <div style={{ position: 'relative', marginBottom: 16 }}>
          <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="input-base" style={{ paddingLeft: 38, maxWidth: 340 }} placeholder="Search menu…" />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} style={{ marginBottom: 24 }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 10 }}>{cat}</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
                {items.map(item => {
                  const inCart = cart.find(c => c.id === item.id)
                  return (
                    <button key={item.id} onClick={() => addToCart(item)} style={{
                      textAlign: 'left', padding: '14px 16px', borderRadius: 12, cursor: 'pointer',
                      background: inCart ? 'rgba(255,107,53,0.08)' : 'var(--bg-card)',
                      border: `1.5px solid ${inCart ? 'rgba(255,107,53,0.4)' : 'var(--border)'}`,
                      transition: 'all 0.15s', fontFamily: 'inherit',
                    }}
                      onMouseEnter={e => { if (!inCart) e.currentTarget.style.borderColor = 'var(--text-muted)' }}
                      onMouseLeave={e => { if (!inCart) e.currentTarget.style.borderColor = 'var(--border)' }}
                    >
                      <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.83rem', lineHeight: 1.3 }}>{item.name}</p>
                      <p style={{ color: '#ff6b35', fontWeight: 700, fontSize: '0.875rem', marginTop: 5 }}>₹{item.price.toFixed(2)}</p>
                      {inCart && <p style={{ color: '#ff6b35', fontSize: '0.7rem', marginTop: 3, fontWeight: 600 }}>× {inCart.qty} added</p>}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right: Order panel ── */}
      <div style={{ width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Order details card */}
        <div className="card" style={{ padding: '18px 20px' }}>
          <p style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.85rem', marginBottom: 14 }}>Order Details</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

            {/* Table & Room */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Table size={11} /> Table No.
                </label>
                <input value={tableNo} onChange={e => setTableNo(e.target.value)}
                  className="input-base" style={{ fontSize: '0.8rem' }} placeholder="e.g. T1" />
              </div>
              <div>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Hotel size={11} /> Room No.
                </label>
                <input value={roomNo} onChange={e => setRoomNo(e.target.value)}
                  className="input-base" style={{ fontSize: '0.8rem' }} placeholder="e.g. 201" />
              </div>
            </div>

            {/* Customer info — optional */}
            <div>
              <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <User size={11} /> Customer Name <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
              </label>
              <input value={customerName} onChange={e => setCustomerName(e.target.value)}
                className="input-base" style={{ fontSize: '0.8rem' }} placeholder="Guest name" />
            </div>
            <div>
              <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Phone size={11} /> Phone <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
              </label>
              <input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)}
                className="input-base" style={{ fontSize: '0.8rem' }} placeholder="+91 XXXXX XXXXX" />
            </div>
          </div>
        </div>

        {/* Cart */}
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingCart size={15} color="#ff6b35" />
            <span style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.875rem' }}>Cart</span>
            {cart.length > 0 && (
              <span style={{
                marginLeft: 'auto', minWidth: 20, height: 20, background: '#ff6b35', color: '#fff',
                borderRadius: 99, fontSize: '0.7rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px',
              }}>{cart.reduce((s, c) => s + c.qty, 0)}</span>
            )}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
            {!cart.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', gap: 8 }}>
                <ShoppingCart size={28} style={{ opacity: 0.25 }} />
                <p style={{ fontSize: '0.8rem' }}>Tap items to add</p>
              </div>
            ) : cart.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '8px 10px', background: 'var(--bg-hover)', borderRadius: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: 2 }}>₹{c.price.toFixed(2)} × {c.qty}</p>
                </div>
                <p style={{ color: '#ff6b35', fontWeight: 700, fontSize: '0.82rem', flexShrink: 0 }}>₹{(c.price * c.qty).toFixed(2)}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                  <button onClick={() => updateQty(c.id, -1)} style={{ width: 24, height: 24, borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--bg-card)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-sub)' }}>
                    <Minus size={11} />
                  </button>
                  <span style={{ width: 20, textAlign: 'center', fontWeight: 700, color: 'var(--text)', fontSize: '0.82rem' }}>{c.qty}</span>
                  <button onClick={() => updateQty(c.id, 1)} style={{ width: 24, height: 24, borderRadius: 6, border: '1.5px solid var(--border)', background: 'var(--bg-card)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-sub)' }}>
                    <Plus size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Totals + create order */}
          <div style={{ padding: '14px 18px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-sub)', marginBottom: 7 }}>
              <span>Subtotal</span><span style={{ color: 'var(--text)', fontWeight: 600 }}>₹{subtotal.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-sub)', marginBottom: 7 }}>
              <span>Tax</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input type="number" min="0" max="30" value={taxRate} onChange={e => setTaxRate(e.target.value)}
                  style={{ width: 36, background: 'var(--bg-input)', border: '1.5px solid var(--border)', borderRadius: 6, padding: '2px 4px', textAlign: 'center', color: 'var(--text)', fontSize: '0.75rem', fontFamily: 'inherit', outline: 'none' }} />
                <span>%</span>
                <span style={{ color: 'var(--text)', fontWeight: 600, marginLeft: 4 }}>₹{tax.toFixed(2)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-sub)', marginBottom: 12 }}>
              <span>Discount ₹</span>
              <input type="number" min="0" value={discount} onChange={e => setDiscount(e.target.value)}
                style={{ width: 60, background: 'var(--bg-input)', border: '1.5px solid var(--border)', borderRadius: 6, padding: '2px 6px', textAlign: 'right', color: 'var(--text)', fontSize: '0.75rem', fontFamily: 'inherit', outline: 'none' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--border)', marginBottom: 14 }}>
              <span style={{ fontWeight: 800, color: 'var(--text)', fontSize: '0.95rem' }}>Total</span>
              <span style={{ fontWeight: 800, color: '#ff6b35', fontSize: '1rem' }}>₹{total.toFixed(2)}</span>
            </div>
            <button onClick={handleCreateOrder} disabled={!cart.length || placing} className="btn-primary" style={{ width: '100%' }}>
              {placing
                ? <span className="spin" style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />
                : <ShoppingCart size={15} />}
              {placing ? 'Creating…' : 'Create Order'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Order created toast/modal ── */}
      {lastOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}>
          <div className="card animate-in" style={{ width: '100%', maxWidth: 400, padding: '28px 32px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <span style={{ fontSize: '1.6rem' }}>✅</span>
            </div>
            <h2 style={{ fontWeight: 800, color: 'var(--text)', fontSize: '1.1rem', marginBottom: 6 }}>Order Created!</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 4 }}>
              #{lastOrder.id?.slice(-8).toUpperCase()}
              {lastOrder.table_no && ` · Table ${lastOrder.table_no}`}
              {lastOrder.room_no && ` · Room ${lastOrder.room_no}`}
            </p>
            <p style={{ color: '#ff6b35', fontWeight: 700, fontSize: '1.1rem', marginBottom: 20 }}>₹{lastOrder.total?.toFixed(2)}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: 20 }}>
              Order is now in <strong>Active Orders</strong>. Go there to collect payment.
            </p>
            <div style={{ display: 'none' }}><Receipt ref={receiptRef} order={lastOrder} /></div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setLastOrder(null)} className="btn-ghost" style={{ flex: 1 }}>New Order</button>
              <button onClick={handlePrint} className="btn-primary" style={{ flex: 1 }}>
                <Printer size={14} /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
