import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabaseClient'
import Loader from '../../components/Loader'

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false })
    setOrders(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function updateStatus(orderId, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('Order status updated')
    load()
  }

  if (loading) return <Loader label="Loading orders…" />

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">Orders</h1>

      <div className="mt-8 space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-brand-600">
                  Order #{order.id.slice(0, 8)} · {new Date(order.created_at).toLocaleString()}
                </p>
                <p className="mt-1 font-semibold text-brand-900">
                  {order.shipping_name} · ${order.total.toFixed(2)}
                </p>
              </div>

              <select
                value={order.status}
                onChange={(e) => updateStatus(order.id, e.target.value)}
                className="input !w-auto"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setExpanded(expanded === order.id ? null : order.id)}
              className="mt-3 text-sm font-medium text-brand-700 underline"
            >
              {expanded === order.id ? 'Hide details' : 'View details'}
            </button>

            {expanded === order.id && (
              <div className="mt-3 border-t border-brand-100 pt-3 text-sm">
                <p className="text-brand-700">
                  {order.shipping_address}, {order.shipping_city} {order.shipping_postal_code}
                </p>
                <p className="text-brand-700">Phone: {order.shipping_phone}</p>
                <ul className="mt-2 space-y-1 text-brand-700">
                  {order.order_items.map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span>
                        {item.product_name}
                        {item.variant_label && <span className="text-brand-500"> ({item.variant_label})</span>}
                        {' '}× {item.quantity}
                      </span>
                      <span>${(item.price * item.quantity).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
        {orders.length === 0 && <p className="text-brand-600">No orders yet.</p>}
      </div>
    </div>
  )
}
