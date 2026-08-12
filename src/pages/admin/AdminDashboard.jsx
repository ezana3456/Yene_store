import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import Loader from '../../components/Loader'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ count: productCount }, { data: orders }] = await Promise.all([
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('total, status'),
      ])

      const revenue = (orders ?? [])
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + Number(o.total), 0)

      const pendingCount = (orders ?? []).filter((o) => o.status === 'pending').length

      setStats({
        productCount: productCount ?? 0,
        orderCount: orders?.length ?? 0,
        pendingCount,
        revenue,
      })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <Loader label="Loading dashboard…" />

  const cards = [
    { label: 'Total products', value: stats.productCount },
    { label: 'Total orders', value: stats.orderCount },
    { label: 'Pending orders', value: stats.pendingCount },
    { label: 'Revenue', value: `$${stats.revenue.toFixed(2)}` },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">Admin dashboard</h1>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <p className="text-sm text-brand-600">{c.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-brand-900">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link to="/admin/products" className="btn-primary">Manage products</Link>
        <Link to="/admin/orders" className="btn-outline">Manage orders</Link>
      </div>
    </div>
  )
}
