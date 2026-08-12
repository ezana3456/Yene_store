import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useCart } from '../context/CartContext'

const NEW_WINDOW_DAYS = 14

export default function ProductCard({ product }) {
  const { addItem } = useCart()
  const outOfStock = product.stock <= 0
  const lowStock = !outOfStock && product.stock <= 5

  const isNew =
    product.created_at &&
    (Date.now() - new Date(product.created_at).getTime()) / (1000 * 60 * 60 * 24) <= NEW_WINDOW_DAYS

  const categoryName = product.categories?.name

  function handleQuickAdd(e) {
    e.preventDefault()
    e.stopPropagation()
    if (outOfStock) return
    addItem(product, 1)
    toast.success(`Added ${product.name} to cart`)
  }

  return (
    <Link
      to={`/product/${product.slug}`}
      className="card group relative flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-brand-50">
        <img
          src={product.image_url}
          alt={product.name}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            outOfStock ? 'grayscale' : ''
          }`}
          loading="lazy"
        />

        {/* Top-left status badges */}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {outOfStock && (
            <span className="rounded bg-ink/80 px-2 py-1 text-[11px] font-medium text-white">
              Out of stock
            </span>
          )}
          {!outOfStock && isNew && (
            <span className="rounded bg-brass-500 px-2 py-1 text-[11px] font-semibold text-ink">
              New
            </span>
          )}
          {lowStock && (
            <span className="rounded bg-red-600/90 px-2 py-1 text-[11px] font-medium text-white">
              Only {product.stock} left
            </span>
          )}
        </div>

        {/* Quick add button, revealed on hover (desktop) */}
        {!outOfStock && (
          <button
            onClick={handleQuickAdd}
            aria-label={`Add ${product.name} to cart`}
            className="absolute bottom-2 right-2 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-white text-brand-700 opacity-0 shadow-md transition-all duration-200 hover:bg-brand-500 hover:text-white group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        {categoryName && (
          <span className="text-[11px] font-medium uppercase tracking-wide text-brand-500">
            {categoryName}
          </span>
        )}
        <h3 className="mt-0.5 font-display text-base font-medium leading-snug text-brand-900">
          {product.name}
        </h3>
        <div className="mt-auto flex items-center justify-between pt-3">
          <p className="text-sm font-semibold text-brand-700">${product.price.toFixed(2)}</p>
          {!outOfStock && (
            <span className="hidden text-xs text-brand-500 sm:inline">Tap + to add</span>
          )}
        </div>
      </div>
    </Link>
  )
}
