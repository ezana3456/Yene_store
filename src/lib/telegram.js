import { useEffect, useState } from 'react'

export function getTelegramWebApp() {
  if (typeof window === 'undefined') return null
  return window.Telegram?.WebApp ?? null
}

export function isTelegramMiniApp() {
  const webApp = getTelegramWebApp()
  return Boolean(webApp?.initData)
}

/**
 * Initializes the Telegram Mini App SDK on mount (ready + expand), and
 * returns whether we're running inside Telegram plus the raw initData
 * string needed to authenticate with the telegram-auth Edge Function.
 */
export function useTelegramWebApp() {
  const [ready, setReady] = useState(false)
  const webApp = getTelegramWebApp()

  useEffect(() => {
    if (!webApp) {
      setReady(true)
      return
    }
    webApp.ready()
    webApp.expand()
    setReady(true)
  }, [webApp])

  return {
    ready,
    webApp,
    isMiniApp: Boolean(webApp?.initData),
    initData: webApp?.initData ?? null,
    telegramUser: webApp?.initDataUnsafe?.user ?? null,
    colorScheme: webApp?.colorScheme ?? 'light',
  }
}

/**
 * Shows Telegram's native bottom MainButton while the component is mounted,
 * wired to onClick. Falls back to doing nothing outside of Telegram, so
 * pages can call this unconditionally and just also render their own
 * regular button for the web.
 */
export function useTelegramMainButton({ text, onClick, show = true, color, disabled = false }) {
  const webApp = getTelegramWebApp()

  useEffect(() => {
    if (!webApp?.MainButton) return

    const button = webApp.MainButton
    button.setText(text)
    if (color) button.color = color
    disabled ? button.disable() : button.enable()

    if (show) button.show()
    else button.hide()

    button.onClick(onClick)

    return () => {
      button.offClick(onClick)
      button.hide()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webApp, text, show, disabled, onClick])
}
