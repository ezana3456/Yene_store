import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(undefined)
const STORAGE_KEY = 'shopfront_cart'

function cartLineId(productId, variantId) {
  return variantId ? `${productId}::${variantId}` : productId
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  // variant (optional): { id, label, price, stock }
  function addItem(product, quantity = 1, variant = null) {
    const lineId = cartLineId(product.id, variant?.id)
    const price = variant?.price ?? product.price
    const stock = variant?.stock ?? product.stock ?? 99

    setItems((prev) => {
      const existing = prev.find((i) => i.lineId === lineId)
      if (existing) {
        return prev.map((i) =>
          i.lineId === lineId
            ? { ...i, quantity: Math.min(i.quantity + quantity, stock) }
            : i
        )
      }
      return [
        ...prev,
        {
          lineId,
          id: product.id,
          variantId: variant?.id ?? null,
          variantLabel: variant?.label ?? null,
          name: product.name,
          price,
          image_url: variant?.image_url ?? product.image_url,
          stock,
          quantity,
        },
      ]
    })
  }

  function updateQuantity(lineId, quantity) {
    setItems((prev) =>
      prev
        .map((i) => (i.lineId === lineId ? { ...i, quantity } : i))
        .filter((i) => i.quantity > 0)
    )
  }

  function removeItem(lineId) {
    setItems((prev) => prev.filter((i) => i.lineId !== lineId))
  }

  function clearCart() {
    setItems([])
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)

  const value = { items, addItem, updateQuantity, removeItem, clearCart, subtotal, itemCount }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (ctx === undefined) throw new Error('useCart must be used within CartProvider')
  return ctx
}
