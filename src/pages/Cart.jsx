import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useTelegramMainButton } from '../lib/telegram'

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  function handleCheckout() {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } })
      return
    }
    navigate('/checkout')
  }

  useTelegramMainButton({
    text: `Checkout · $${subtotal.toFixed(2)}`,
    onClick: handleCheckout,
    show: items.length > 0,
  })

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-lg text-brand-900">Your cart is empty.</p>
        <Link to="/" className="btn-primary mt-6 inline-flex">Continue shopping</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">Your cart</h1>

      <div className="mt-8 divide-y divide-brand-100 rounded-lg border border-brand-100 bg-white">
        {items.map((item) => (
          <div key={item.lineId} className="flex items-center gap-4 p-4">
            <img src={item.image_url} alt={item.name} className="h-20 w-20 rounded-md object-cover" />
            <div className="flex-1">
              <p className="font-medium text-brand-900">{item.name}</p>
              {item.variantLabel && (
                <p className="text-xs text-brand-500">{item.variantLabel}</p>
              )}
              <p className="text-sm text-brand-600">${item.price.toFixed(2)} each</p>
            </div>
            <div className="flex items-center rounded-md border border-brand-100">
              <button
                onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                className="px-3 py-1 text-brand-700"
              >
                −
              </button>
              <span className="w-8 text-center text-sm">{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.lineId, Math.min(item.stock ?? 99, item.quantity + 1))}
                className="px-3 py-1 text-brand-700"
              >
                +
              </button>
            </div>
            <p className="w-20 text-right font-medium text-brand-900">
              ${(item.price * item.quantity).toFixed(2)}
            </p>
            <button
              onClick={() => removeItem(item.lineId)}
              className="text-sm text-brand-500 hover:text-red-600"
              aria-label={`Remove ${item.name}`}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-end gap-3">
        <p className="text-lg font-semibold text-brand-900">Subtotal: ${subtotal.toFixed(2)}</p>
        <button onClick={handleCheckout} className="btn-primary">
          Proceed to checkout
        </button>
      </div>
    </div>
  )
}
