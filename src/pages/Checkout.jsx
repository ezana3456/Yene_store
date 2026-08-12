import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabaseClient'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useTelegramMainButton } from '../lib/telegram'

const initialForm = {
  name: '',
  address: '',
  city: '',
  postalCode: '',
  phone: '',
}

const STEPS = [
  { key: 'shipping', label: 'Shipping' },
  { key: 'review', label: 'Review & pay' },
]

function StepIndicator({ stepIndex }) {
  return (
    <div className="flex items-center">
      {STEPS.map((step, i) => {
        const done = i < stepIndex
        const active = i === stepIndex
        const isLast = i === STEPS.length - 1
        return (
          <div key={step.key} className="flex items-center">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                  done
                    ? 'bg-brand-500 text-white'
                    : active
                    ? 'border-2 border-brand-500 text-brand-700'
                    : 'bg-brand-100 text-brand-500'
                }`}
              >
                {done ? (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                ) : (
                  i + 1
                )}
              </div>
              <span className={`text-sm font-medium ${active || done ? 'text-brand-900' : 'text-brand-500'}`}>
                {step.label}
              </span>
            </div>
            {!isLast && <div className={`mx-3 h-0.5 w-10 sm:w-16 ${done ? 'bg-brand-500' : 'bg-brand-100'}`} />}
          </div>
        )
      })}
    </div>
  )
}

function OrderSummary({ items, subtotal }) {
  const shipping = subtotal >= 75 || subtotal === 0 ? 0 : 6.99
  const total = subtotal + shipping

  return (
    <div className="card sticky top-24 p-5">
      <h2 className="font-display text-lg font-semibold text-brand-900">Order summary</h2>
      <ul className="mt-4 space-y-3 border-b border-brand-100 pb-4 text-sm">
        {items.map((item) => (
          <li key={item.lineId} className="flex items-center gap-3">
            <div className="relative">
              <img src={item.image_url} alt={item.name} className="h-12 w-12 rounded-md object-cover" />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                {item.quantity}
              </span>
            </div>
            <div className="flex-1">
              <span className="block text-brand-800">{item.name}</span>
              {item.variantLabel && <span className="block text-xs text-brand-500">{item.variantLabel}</span>}
            </div>
            <span className="text-brand-700">${(item.price * item.quantity).toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between text-brand-700">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-brand-700">
          <span>Shipping</span>
          <span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
        </div>
        <div className="flex justify-between border-t border-brand-100 pt-2 text-base font-semibold text-brand-900">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>
      {shipping > 0 && (
        <p className="mt-3 text-xs text-brand-500">
          Add ${(75 - subtotal).toFixed(2)} more to get free shipping.
        </p>
      )}
    </div>
  )
}

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)
  const [form, setForm] = useState({ ...initialForm, name: profile?.full_name ?? '' })
  const [placing, setPlacing] = useState(false)

  const shippingCost = subtotal >= 75 ? 0 : 6.99
  const total = subtotal + shippingCost

  useTelegramMainButton({
    text: stepIndex === 0 ? 'Continue to review' : `Place order · $${total.toFixed(2)}`,
    onClick: () => {
      if (stepIndex === 0) handleContinueToReview()
      else handlePlaceOrder()
    },
    show: items.length > 0,
    disabled: placing,
  })

  if (items.length === 0) {
    navigate('/cart')
    return null
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleContinueToReview(e) {
    e?.preventDefault?.()
    setStepIndex(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handlePlaceOrder() {
    setPlacing(true)

    try {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          status: 'pending',
          total,
          shipping_name: form.name,
          shipping_address: form.address,
          shipping_city: form.city,
          shipping_postal_code: form.postalCode,
          shipping_phone: form.phone,
        })
        .select()
        .single()

      if (orderError) throw orderError

      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.id,
        variant_id: item.variantId,
        product_name: item.name,
        variant_label: item.variantLabel,
        quantity: item.quantity,
        price: item.price,
      }))

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
      if (itemsError) throw itemsError

      clearCart()
      navigate(`/order-success/${order.id}`)
    } catch (err) {
      toast.error(err.message || 'Could not place order')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">Checkout</h1>

      <div className="mt-6">
        <StepIndicator stepIndex={stepIndex} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {stepIndex === 0 && (
            <form onSubmit={handleContinueToReview} className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-brand-800">Full name</label>
                <input name="name" required value={form.name} onChange={handleChange} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-brand-800">Address</label>
                <input name="address" required value={form.address} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-brand-800">City</label>
                <input name="city" required value={form.city} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-brand-800">Postal code</label>
                <input name="postalCode" required value={form.postalCode} onChange={handleChange} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-brand-800">Phone</label>
                <input name="phone" required value={form.phone} onChange={handleChange} className="input" />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button type="submit" className="btn-primary w-full sm:w-auto">
                  Continue to review
                </button>
              </div>
            </form>
          )}

          {stepIndex === 1 && (
            <div>
              <div className="card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-brand-900">Shipping to</h2>
                  <button
                    onClick={() => setStepIndex(0)}
                    className="text-sm font-medium text-brand-700 underline"
                  >
                    Edit
                  </button>
                </div>
                <p className="mt-2 text-sm text-brand-700">
                  {form.name}<br />
                  {form.address}, {form.city} {form.postalCode}<br />
                  {form.phone}
                </p>
              </div>

              <div className="mt-6 rounded-lg border border-dashed border-brand-300 bg-brand-50 p-4">
                <p className="text-sm font-medium text-brand-800">Payment</p>
                <p className="mt-1 text-sm text-brand-600">
                  Mock payment — placing your order simulates a successful charge of ${total.toFixed(2)}.
                  No real card is charged.
                </p>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={placing}
                className="btn-primary mt-6 w-full sm:w-auto"
              >
                {placing ? 'Placing order…' : `Place order — $${total.toFixed(2)}`}
              </button>
            </div>
          )}
        </div>

        <div>
          <OrderSummary items={items} subtotal={subtotal} />
        </div>
      </div>
    </div>
  )
}
