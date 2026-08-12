import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import Loader from '../components/Loader'

const STEPS = ['pending', 'processing', 'shipped', 'delivered']

const STATUS_LABELS = {
  pending: 'Placed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const FILTERS = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled']

function OrderProgress({ status }) {
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-red-600">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-100">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </span>
        Order cancelled
      </div>
    )
  }

  const currentIndex = STEPS.indexOf(status)

  return (
    <div className="flex items-center">
      {STEPS.map((step, i) => {
        const done = i <= currentIndex
        const isLast = i === STEPS.length - 1
        return (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                  done ? 'bg-brand-500 text-white' : 'bg-brand-100 text-brand-500'
                }`}
              >
                {done ? (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3 w-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                ) : (
                  i + 1
                )}
              </div>
              <span className={`mt-1 hidden text-[11px] sm:block ${done ? 'text-brand-800' : 'text-brand-400'}`}>
                {STATUS_LABELS[step]}
              </span>
            </div>
            {!isLast && (
              <div className={`mx-1.5 h-0.5 w-6 sm:w-10 ${i < currentIndex ? 'bg-brand-500' : 'bg-brand-100'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

const statusStyles = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
}

export default function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortNewestFirst, setSortNewestFirst] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*, products(image_url, slug))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      setOrders(data ?? [])
      setLoading(false)
    }
    load()
  }, [user])

  const counts = useMemo(() => {
    const c = { all: orders.length }
    FILTERS.slice(1).forEach((s) => {
      c[s] = orders.filter((o) => o.status === s).length
    })
    return c
  }, [orders])

  const visible = useMemo(() => {
    let list = orders

    if (filter !== 'all') {
      list = list.filter((o) => o.status === filter)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.order_items.some((item) => item.product_name.toLowerCase().includes(q))
      )
    }

    list = [...list].sort((a, b) => {
      const diff = new Date(a.created_at) - new Date(b.created_at)
      return sortNewestFirst ? -diff : diff
    })

    return list
  }, [orders, filter, search, sortNewestFirst])

  if (loading) return <Loader label="Loading your orders…" />

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-lg text-brand-900">You haven't placed any orders yet.</p>
        <Link to="/" className="btn-primary mt-6 inline-flex">Start shopping</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold text-brand-900">My orders</h1>
        <button
          onClick={() => setSortNewestFirst((v) => !v)}
          className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5h13.5M3 12h9.75M3 16.5h6M17.25 4.5v15m0 0l-3-3m3 3l3-3" />
          </svg>
          {sortNewestFirst ? 'Newest first' : 'Oldest first'}
        </button>
      </div>

      {/* Status filter tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
              filter === f ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
            }`}
          >
            {f === 'all' ? 'All' : STATUS_LABELS[f]} <span className="opacity-70">({counts[f] ?? 0})</span>
          </button>
        ))}
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by order number or product…"
        className="input mt-4"
      />

      {visible.length === 0 && (
        <p className="mt-10 text-center text-brand-600">No orders match your filters.</p>
      )}

      <div className="mt-6 space-y-4">
        {visible.map((order) => {
          const isOpen = expanded === order.id
          const previewItems = order.order_items.slice(0, 4)

          return (
            <div key={order.id} className="card overflow-hidden">
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-brand-600">
                      Order #{order.id.slice(0, 8)} · {new Date(order.created_at).toLocaleDateString(undefined, {
                        year: 'numeric', month: 'short', day: 'numeric',
                      })}
                    </p>
                    <p className="mt-1 font-semibold text-brand-900">${order.total.toFixed(2)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyles[order.status]}`}>
                    {order.status}
                  </span>
                </div>

                <div className="mt-4">
                  <OrderProgress status={order.status} />
                </div>

                {/* Thumbnail preview row */}
                <div className="mt-4 flex items-center gap-2">
                  {previewItems.map((item) => (
                    <img
                      key={item.id}
                      src={item.products?.image_url}
                      alt={item.product_name}
                      className="h-12 w-12 rounded-md border border-brand-100 object-cover"
                    />
                  ))}
                  {order.order_items.length > 4 && (
                    <span className="flex h-12 w-12 items-center justify-center rounded-md border border-brand-100 bg-brand-50 text-xs font-medium text-brand-600">
                      +{order.order_items.length - 4}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => setExpanded(isOpen ? null : order.id)}
                  className="mt-4 text-sm font-medium text-brand-700 underline"
                >
                  {isOpen ? 'Hide details' : 'View details'}
                </button>
              </div>

              {isOpen && (
                <div className="border-t border-brand-100 bg-brand-50/50 px-5 py-4 text-sm">
                  <ul className="space-y-2">
                    {order.order_items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.products?.image_url}
                            alt={item.product_name}
                            className="h-10 w-10 rounded object-cover"
                          />
                          {item.products?.slug ? (
                            <Link to={`/product/${item.products.slug}`} className="text-brand-800 hover:underline">
                              {item.product_name} × {item.quantity}
                            </Link>
                          ) : (
                            <span className="text-brand-700">{item.product_name} × {item.quantity}</span>
                          )}
                          {item.variant_label && (
                            <span className="ml-1 text-xs text-brand-500">({item.variant_label})</span>
                          )}
                        </div>
                        <span className="text-brand-700">${(item.price * item.quantity).toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
