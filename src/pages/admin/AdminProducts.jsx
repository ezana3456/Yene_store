import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabaseClient'
import Loader from '../../components/Loader'

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('products')
      .select('*, categories(name)')
      .order('created_at', { ascending: false })
    setProducts(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function toggleActive(product) {
    const { error } = await supabase
      .from('products')
      .update({ is_active: !product.is_active })
      .eq('id', product.id)
    if (error) {
      toast.error(error.message)
      return
    }
    load()
  }

  async function handleDelete(product) {
    if (!confirm(`Delete "${product.name}"? This can't be undone.`)) return
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success('Product deleted')
    load()
  }

  if (loading) return <Loader label="Loading products…" />

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold text-brand-900">Products</h1>
        <Link to="/admin/products/new" className="btn-primary">Add product</Link>
      </div>

      <div className="mt-8 overflow-x-auto rounded-lg border border-brand-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50 text-brand-700">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="flex items-center gap-3 px-4 py-3">
                  <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded object-cover" />
                  <span className="font-medium text-brand-900">{p.name}</span>
                </td>
                <td className="px-4 py-3 text-brand-700">{p.categories?.name ?? '—'}</td>
                <td className="px-4 py-3 text-brand-700">${p.price.toFixed(2)}</td>
                <td className="px-4 py-3 text-brand-700">{p.stock}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleActive(p)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      p.is_active ? 'bg-green-100 text-green-800' : 'bg-brand-100 text-brand-700'
                    }`}
                  >
                    {p.is_active ? 'Active' : 'Hidden'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/admin/products/${p.id}/edit`}
                    className="mr-3 text-sm font-medium text-brand-700 hover:underline"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(p)}
                    className="text-sm font-medium text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && (
          <p className="p-6 text-center text-brand-600">No products yet.</p>
        )}
      </div>
    </div>
  )
}
