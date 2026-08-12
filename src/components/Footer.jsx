export default function Footer() {
  return (
    <footer className="mt-24 border-t border-brand-100 bg-brand-900 text-brand-100">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm">
        <p className="font-display text-lg text-white">Fieldstock Co.</p>
        <p className="mt-2 max-w-md text-brand-300">
          Everyday goods built to last. This is a demo storefront — checkout is
          simulated and no real payment is processed.
        </p>
        <p className="mt-6 text-xs text-brand-300">
          &copy; {new Date().getFullYear()} Fieldstock Co. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
