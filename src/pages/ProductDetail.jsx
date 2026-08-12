import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabaseClient'
import { useCart } from '../context/CartContext'
import Loader from '../components/Loader'
import ProductCard from '../components/ProductCard'

export default function ProductDetail() {
  const { slug } = useParams()
  const { addItem } = useCart()
  const [product, setProduct] = useState(null)
  const [variants, setVariants] = useState([])
  const [related, setRelated] = useState([])
  const [activeImage, setActiveImage] = useState(0)
  const [selectedSize, setSelectedSize] = useState(null)
  const [selectedColor, setSelectedColor] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setActiveImage(0)
      setSelectedSize(null)
      setSelectedColor(null)

      const { data, error } = await supabase
        .from('products')
        .select('*, categories(id, name, slug)')
        .eq('slug', slug)
        .single()

      if (error || !data) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setProduct(data)

      const { data: variantData } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', data.id)
        .order('size')

      setVariants(variantData ?? [])

      if (data.category_id) {
        const { data: relatedData } = await supabase
          .from('products')
          .select('*, categories(name)')
          .eq('category_id', data.category_id)
          .eq('is_active', true)
          .neq('id', data.id)
          .limit(4)
        setRelated(relatedData ?? [])
      } else {
        setRelated([])
      }

      setLoading(false)
    }
    load()
  }, [slug])

  const sizes = useMemo(
    () => [...new Set(variants.filter((v) => v.size).map((v) => v.size))],
    [variants]
  )
  const colors = useMemo(
    () => [...new Set(variants.filter((v) => v.color).map((v) => v.color))],
    [variants]
  )
  const hasVariants = variants.length > 0

  const selectedVariant = useMemo(() => {
    if (!hasVariants) return null
    return (
      variants.find(
        (v) =>
          (sizes.length === 0 || v.size === selectedSize) &&
          (colors.length === 0 || v.color === selectedColor)
      ) ?? null
    )
  }, [variants, selectedSize, selectedColor, sizes, colors, hasVariants])

  if (loading) return <Loader label="Loading product…" />

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-lg text-brand-900">We couldn't find that product.</p>
        <Link to="/" className="btn-primary mt-6 inline-flex">Back to shop</Link>
      </div>
    )
  }

  const gallery = product.images?.length ? product.images : [product.image_url].filter(Boolean)
  const needsSelection = hasVariants && !selectedVariant
  const effectiveStock = hasVariants ? (selectedVariant?.stock ?? 0) : product.stock
  const effectivePrice = selectedVariant?.price_override ?? product.price
  const outOfStock = !needsSelection && effectiveStock <= 0

  function handleAddToCart() {
    if (needsSelection) {
      toast.error(sizes.length && !selectedSize ? 'Please select a size' : 'Please select an option')
      return
    }

    const variantPayload = selectedVariant
      ? {
          id: selectedVariant.id,
          label: [selectedVariant.size, selectedVariant.color].filter(Boolean).join(' / '),
          price: selectedVariant.price_override ?? product.price,
          stock: selectedVariant.stock,
        }
      : null

    addItem(product, quantity, variantPayload)
    toast.success(
      `Added ${quantity} × ${product.name}${variantPayload ? ` (${variantPayload.label})` : ''} to cart`
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-brand-500">
        <Link to="/" className="hover:text-brand-800">Home</Link>
        <span>/</span>
        {product.categories ? (
          <>
            <Link to={`/?category=${product.categories.id}`} className="hover:text-brand-800">
              {product.categories.name}
            </Link>
            <span>/</span>
          </>
        ) : null}
        <span className="text-brand-800">{product.name}</span>
      </nav>

      <div className="grid gap-10 sm:grid-cols-2">
        {/* Image gallery */}
        <div>
          <div className="aspect-square overflow-hidden rounded-xl bg-brand-50">
            <img
              src={gallery[activeImage]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2">
              {gallery.map((src, i) => (
                <button
                  key={src + i}
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-16 overflow-hidden rounded-md border-2 transition ${
                    activeImage === i ? 'border-brand-500' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt={`${product.name} view ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {product.categories && (
            <span className="text-xs font-medium uppercase tracking-wide text-brand-500">
              {product.categories.name}
            </span>
          )}
          <h1 className="mt-1 font-display text-3xl font-semibold text-brand-900">{product.name}</h1>
          <p className="mt-2 text-2xl font-semibold text-brand-700">${effectivePrice.toFixed(2)}</p>
          <p className="mt-4 leading-relaxed text-brand-700">{product.description}</p>

          {/* Size selector */}
          {sizes.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-medium text-brand-800">
                Size {selectedSize && <span className="font-normal text-brand-500">— {selectedSize}</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => {
                  const variantForSize = variants.find(
                    (v) => v.size === size && (colors.length === 0 || v.color === selectedColor)
                  )
                  const disabled = colors.length > 0 && selectedColor && !variantForSize
                  const soldOut = variantForSize && variantForSize.stock <= 0
                  return (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      disabled={disabled}
                      className={`min-w-[2.75rem] rounded-md border px-3 py-1.5 text-sm font-medium transition ${
                        selectedSize === size
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : soldOut
                          ? 'border-brand-100 text-brand-300 line-through'
                          : 'border-brand-200 text-brand-700 hover:border-brand-500'
                      } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Color selector */}
          {colors.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-brand-800">
                Color {selectedColor && <span className="font-normal text-brand-500">— {selectedColor}</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-md border px-3 py-1.5 text-sm font-medium capitalize transition ${
                      selectedColor === color
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-brand-200 text-brand-700 hover:border-brand-500'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-4 text-sm text-brand-600">
            {needsSelection
              ? 'Select options to see availability'
              : outOfStock
              ? 'Currently out of stock'
              : effectiveStock <= 5
              ? `Only ${effectiveStock} left in stock`
              : `${effectiveStock} in stock`}
          </p>

          {!outOfStock && (
            <div className="mt-6 flex items-center gap-4">
              <div className="flex items-center rounded-md border border-brand-100">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-lg text-brand-700"
                >
                  −
                </button>
                <span className="w-10 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(effectiveStock || 99, q + 1))}
                  className="px-3 py-2 text-lg text-brand-700"
                >
                  +
                </button>
              </div>
              <button onClick={handleAddToCart} className="btn-primary flex-1">
                Add to cart
              </button>
            </div>
          )}

          <div className="mt-8 space-y-2 border-t border-brand-100 pt-6 text-sm text-brand-600">
            <p className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 text-brand-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.25h5.379c.621 0 1.129.504 1.09 1.124a17.902 17.902 0 01-3.213 9.193" />
              </svg>
              Free shipping on orders over $75
            </p>
            <p className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 text-brand-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35" />
              </svg>
              30-day return policy
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-semibold text-brand-900">You may also like</h2>
          <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
