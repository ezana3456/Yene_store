import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

export default function Navbar() {
  const { user, profile, isAdmin, isTelegram, signOut } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleSignOut() {
    setMenuOpen(false)
    await signOut()
    navigate('/')
  }

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link
          to="/"
          onClick={closeMenu}
          className="font-display text-2xl font-semibold tracking-tight text-brand-900"
        >
          Fieldstock&nbsp;Co.
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-brand-700 sm:flex">
          <Link to="/" className="hover:text-brand-900">Shop</Link>
          {user && <Link to="/orders" className="hover:text-brand-900">My Orders</Link>}
          {isAdmin && <Link to="/admin" className="hover:text-brand-900">Admin</Link>}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link to="/cart" onClick={closeMenu} className="relative text-brand-900">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.5l1.5 12.75A2.25 2.25 0 007.487 18h9.026a2.25 2.25 0 002.237-2.02l1.02-9.48H5.25M9 21a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm9 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-brass-500 text-[10px] font-bold text-ink">
                {itemCount}
              </span>
            )}
          </Link>

          {/* Desktop auth controls */}
          <div className="hidden items-center gap-3 text-sm sm:flex">
            {isTelegram ? (
              user && (
                <span className="text-brand-700">
                  {profile?.full_name?.split(' ')[0] || 'there'}
                  {profile?.telegram_username && (
                    <span className="text-brand-400"> · @{profile.telegram_username}</span>
                  )}
                </span>
              )
            ) : user ? (
              <>
                <span className="text-brand-700">
                  Hi, {profile?.full_name?.split(' ')[0] || 'there'}
                </span>
                <button onClick={handleSignOut} className="btn-outline !px-3 !py-1.5 text-xs">
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="btn-primary !px-3 !py-1.5 text-xs">
                Sign in
              </Link>
            )}
          </div>

          {/* Mobile hamburger toggle */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="text-brand-900 sm:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown panel */}
      {menuOpen && (
        <nav className="border-t border-brand-100 bg-paper sm:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 text-sm font-medium text-brand-700">
            <Link to="/" onClick={closeMenu} className="rounded-md px-2 py-2 hover:bg-brand-50 hover:text-brand-900">
              Shop
            </Link>
            {user && (
              <Link to="/orders" onClick={closeMenu} className="rounded-md px-2 py-2 hover:bg-brand-50 hover:text-brand-900">
                My Orders
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" onClick={closeMenu} className="rounded-md px-2 py-2 hover:bg-brand-50 hover:text-brand-900">
                Admin
              </Link>
            )}

            <div className="mt-2 border-t border-brand-100 pt-3">
              {isTelegram ? (
                user && (
                  <p className="px-2 text-brand-700">
                    {profile?.full_name?.split(' ')[0] || 'there'}
                    {profile?.telegram_username && (
                      <span className="text-brand-400"> · @{profile.telegram_username}</span>
                    )}
                  </p>
                )
              ) : user ? (
                <div className="flex items-center justify-between px-2">
                  <span className="text-brand-700">
                    Hi, {profile?.full_name?.split(' ')[0] || 'there'}
                  </span>
                  <button onClick={handleSignOut} className="btn-outline !px-3 !py-1.5 text-xs">
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="btn-primary mx-2 flex !py-1.5 text-xs"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  )
}
