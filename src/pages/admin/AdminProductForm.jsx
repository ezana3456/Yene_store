import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabaseClient'
import Loader from '../../components/Loader'

const emptyForm = {
  name: '',
  slug: '',
  description: '',
  price: '',
  image_url: '',
  images_text: '',
  category_id: '',
  stock: '',
  is_active: true,
  is_featured: false,
}

const emptyVariantRow = () => ({
  key: crypto.randomUUID(),
  size: '',
  color: '',
  sku: '',
  stock: '',
  price_override: '',
})

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
}

export default function AdminProductForm() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [categories, setCategories] = useState([])
  const [variantRows, setVariantRows] = useState([])
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: categoryData } = await supabase.from('categories').select('*').order('name')
      setCategories(categoryData ?? [])

      if (isEditing) {
        const [{ data, error }, { data: variantData }] = await Promise.all([
          supabase.from('products').select('*').eq('id', id).single(),
          supabase.from('product_variants').select('*').eq('product_id', id).order('size'),
        ])

        if (error) {
          toast.error('Could not load product')
          navigate('/admin/products')
          return
        }

        setForm({
          ...data,
          price: String(data.price),
          stock: String(data.stock),
          images_text: (data.images ?? []).join('\n'),
        })

        setVariantRows(
          (variantData ?? []).map((v) => ({
            key: v.id,
            size: v.size ?? '',
            color: v.color ?? '',
            sku: v.sku ?? '',
            stock: String(v.stock ?? 0),
            price_override: v.price_override != null ? String(v.price_override) : '',
          }))
        )
        setLoading(false)
      }
    }
    load()
  }, [id, isEditing, navigate])

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((f) => {
      const next = { ...f, [name]: type === 'checkbox' ? checked : value }
      if (name === 'name' && !isEditing) next.slug = slugify(value)
      return next
    })
  }

  function updateVariantRow(key, field, value) {
    setVariantRows((rows) => rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)))
  }

  function addVariantRow() {
    setVariantRows((rows) => [...rows, emptyVariantRow()])
  }

  function removeVariantRow(key) {
    setVariantRows((rows) => rows.filter((r) => r.key !== key))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)

    const images = form.images_text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      description: form.description,
      price: Number(form.price),
      image_url: form.image_url || images[0] || '',
      images,
      category_id: form.category_id || null,
      stock: Number(form.stock),
      is_active: form.is_active,
      is_featured: form.is_featured,
    }

    try {
      let productId = id

      if (isEditing) {
        const { error } = await supabase.from('products').update(payload).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('products').insert(payload).select().single()
        if (error) throw error
        productId = data.id
      }

      // Replace variant rows wholesale — simplest way to keep the form in sync with the DB.
      const cleanRows = variantRows.filter((r) => r.size.trim() || r.color.trim())

      if (isEditing) {
        const { error: deleteError } = await supabase
          .from('product_variants')
          .delete()
          .eq('product_id', productId)
        if (deleteError) throw deleteError
      }

      if (cleanRows.length > 0) {
        const variantPayload = cleanRows.map((r) => ({
          product_id: productId,
          size: r.size.trim() || null,
          color: r.color.trim() || null,
          sku: r.sku.trim() || null,
          stock: Number(r.stock) || 0,
          price_override: r.price_override.trim() ? Number(r.price_override) : null,
        }))
        const { error: insertError } = await supabase.from('product_variants').insert(variantPayload)
        if (insertError) throw insertError
      }

      toast.success(isEditing ? 'Product updated' : 'Product created')
      navigate('/admin/products')
    } catch (err) {
      toast.error(err.message || 'Could not save product')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader label="Loading product…" />

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">
        {isEditing ? 'Edit product' : 'Add product'}
      </h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Name</label>
          <input name="name" required value={form.name} onChange={handleChange} className="input" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Slug (URL)</label>
          <input name="slug" required value={form.slug} onChange={handleChange} className="input" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Description</label>
          <textarea
            name="description"
            rows={3}
            value={form.description}
            onChange={handleChange}
            className="input"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-brand-800">
              Base price (USD) {variantRows.length > 0 && <span className="font-normal text-brand-500">— used unless a variant overrides it</span>}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="price"
              required
              value={form.price}
              onChange={handleChange}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-brand-800">
              Stock {variantRows.length > 0 && <span className="font-normal text-brand-500">(base, if no variants)</span>}
            </label>
            <input
              type="number"
              min="0"
              name="stock"
              required
              value={form.stock}
              onChange={handleChange}
              className="input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">
            Main image URL
          </label>
          <input name="image_url" value={form.image_url} onChange={handleChange} className="input" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">
            Gallery images (one URL per line, optional)
          </label>
          <textarea
            name="images_text"
            rows={4}
            value={form.images_text}
            onChange={handleChange}
            placeholder="https://…&#10;https://…"
            className="input font-mono text-xs"
          />
          <p className="mt-1 text-xs text-brand-500">
            Shown as a thumbnail strip on the product page. If left blank, the main image is used alone.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Category</label>
          <select name="category_id" value={form.category_id ?? ''} onChange={handleChange} className="input">
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-brand-800">
            <input type="checkbox" name="is_active" checked={form.is_active} onChange={handleChange} />
            Visible in store
          </label>
          <label className="flex items-center gap-2 text-sm text-brand-800">
            <input type="checkbox" name="is_featured" checked={form.is_featured} onChange={handleChange} />
            Show in "Featured" section on homepage
          </label>
        </div>

        {/* Variants editor */}
        <div className="border-t border-brand-100 pt-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-brand-800">Size / color variants</p>
              <p className="text-xs text-brand-500">
                Leave empty for a simple product with no options. Add rows to let customers pick a size and/or color.
              </p>
            </div>
            <button type="button" onClick={addVariantRow} className="btn-outline !px-3 !py-1.5 text-xs">
              + Add variant
            </button>
          </div>

          {variantRows.length > 0 && (
            <div className="mt-4 space-y-3">
              {variantRows.map((row) => (
                <div key={row.key} className="grid grid-cols-12 gap-2 rounded-md border border-brand-100 p-3">
                  <input
                    placeholder="Size (S, M, 9…)"
                    value={row.size}
                    onChange={(e) => updateVariantRow(row.key, 'size', e.target.value)}
                    className="input col-span-3 !py-1.5 text-sm"
                  />
                  <input
                    placeholder="Color (optional)"
                    value={row.color}
                    onChange={(e) => updateVariantRow(row.key, 'color', e.target.value)}
                    className="input col-span-3 !py-1.5 text-sm"
                  />
                  <input
                    placeholder="SKU"
                    value={row.sku}
                    onChange={(e) => updateVariantRow(row.key, 'sku', e.target.value)}
                    className="input col-span-2 !py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={row.stock}
                    onChange={(e) => updateVariantRow(row.key, 'stock', e.target.value)}
                    className="input col-span-2 !py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Price override"
                    value={row.price_override}
                    onChange={(e) => updateVariantRow(row.key, 'price_override', e.target.value)}
                    className="input col-span-1 !py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariantRow(row.key)}
                    className="col-span-1 text-sm text-red-600 hover:underline"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create product'}
          </button>
          <button type="button" onClick={() => navigate('/admin/products')} className="btn-outline">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
