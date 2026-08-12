import { useParams, Link } from 'react-router-dom'

export default function OrderSuccess() {
  const { orderId } = useParams()

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-8 w-8">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      </div>
      <h1 className="font-display text-2xl font-semibold text-brand-900">Order placed!</h1>
      <p className="mt-2 text-sm text-brand-600">
        Order reference: <span className="font-mono">{orderId}</span>
      </p>
      <p className="mt-4 text-brand-700">
        Thanks for your order. You can track its status from your orders page.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/orders" className="btn-primary">View my orders</Link>
        <Link to="/" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  )
}
