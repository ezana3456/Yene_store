import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'

const categoryTileArt = [
  'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=500',
  'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500',
  'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=500',
]

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const activeCategory = searchParams.get('category') || 'all'

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [{ data: productData, error: productError }, { data: categoryData }] =
        await Promise.all([
          supabase
            .from('products')
            .select('*, categories(name)')
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
          supabase.from('categories').select('*').order('name'),
        ])

      if (productError) setError(productError.message)
      setProducts(productData ?? [])
      setCategories(categoryData ?? [])
      setLoading(false)
    }
    load()
  }, [])

  function setActiveCategory(id) {
    if (id === 'all') {
      searchParams.delete('category')
    } else {
      searchParams.set('category', id)
    }
    setSearchParams(searchParams)
  }

  const featured = useMemo(() => products.filter((p) => p.is_featured).slice(0, 4), [products])

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = activeCategory === 'all' || p.category_id === activeCategory
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase())
      return matchesCategory && matchesSearch
    })
  }, [products, activeCategory, search])

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-brand-100 bg-brand-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="font-medium uppercase tracking-widest text-brass-400">New season</p>
          <h1 className="mt-3 max-w-lg font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Everyday goods, built to outlast the everyday.
          </h1>
          <p className="mt-4 max-w-md text-brand-100">
            Honest materials, straightforward pricing, and a checkout that respects your time.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {/* Shop by category */}
        {categories.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-semibold text-brand-900">Shop by category</h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {categories.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setActiveCategory(c.id)}
                  className="group relative h-32 overflow-hidden rounded-xl text-left"
                >
                  <img
                    src={categoryTileArt[i % categoryTileArt.length]}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-brand-900/50 transition-colors group-hover:bg-brand-900/60" />
                  <span className="absolute bottom-3 left-4 font-display text-lg font-semibold text-white">
                    {c.name}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Featured products */}
        {featured.length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-2xl font-semibold text-brand-900">Featured</h2>
            <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* All products */}
        <section className="mt-14 pb-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-2xl font-semibold text-brand-900">
              {activeCategory === 'all'
                ? 'All products'
                : categories.find((c) => c.id === activeCategory)?.name ?? 'Products'}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveCategory('all')}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    activeCategory === 'all'
                      ? 'bg-brand-500 text-white'
                      : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                  }`}
                >
                  All
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveCategory(c.id)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                      activeCategory === c.id
                        ? 'bg-brand-500 text-white'
                        : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Search products…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input sm:max-w-xs"
              />
            </div>
          </div>

          {loading && <Loader label="Loading products…" />}
          {error && (
            <p className="mt-6 rounded-md bg-red-50 p-4 text-sm text-red-700">
              Couldn't load products: {error}. Check your Supabase env vars and that the schema has been run.
            </p>
          )}

          {!loading && !error && filtered.length === 0 && (
            <p className="py-16 text-center text-brand-700">No products match your search.</p>
          )}

          <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
