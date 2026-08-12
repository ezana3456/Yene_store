// supabase/functions/telegram-auth/index.ts
//
// Verifies data sent by the Telegram Mini App SDK (window.Telegram.WebApp.initData)
// against your bot token, then creates/finds a matching Supabase auth user and
// returns a one-time token the frontend can exchange for a real session via
// supabase.auth.verifyOtp(). The bot token never reaches the browser.
//
// Deploy: supabase functions deploy telegram-auth
// Secret: supabase secrets set TELEGRAM_BOT_TOKEN=123456:ABC-your-bot-token

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MAX_AUTH_AGE_SECONDS = 24 * 60 * 60 // reject stale initData after 24h

function hexEncode(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function hmacSha256(keyBytes: Uint8Array, message: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  return crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
}

async function verifyTelegramInitData(initData: string, botToken: string) {
  const params = new URLSearchParams(initData)
  const hash = params.get('hash')
  if (!hash) return { valid: false as const, reason: 'missing hash' }
  params.delete('hash')

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')

  // secret_key = HMAC_SHA256(key="WebAppData", data=bot_token)
  const secretKeyBuffer = await hmacSha256(new TextEncoder().encode('WebAppData'), botToken)
  const computedHashBuffer = await hmacSha256(new Uint8Array(secretKeyBuffer), dataCheckString)
  const computedHash = hexEncode(computedHashBuffer)

  if (computedHash !== hash) return { valid: false as const, reason: 'hash mismatch' }

  const authDate = Number(params.get('auth_date') ?? 0)
  const ageSeconds = Date.now() / 1000 - authDate
  if (!authDate || ageSeconds > MAX_AUTH_AGE_SECONDS) {
    return { valid: false as const, reason: 'stale initData' }
  }

  const userJson = params.get('user')
  if (!userJson) return { valid: false as const, reason: 'missing user' }

  return { valid: true as const, user: JSON.parse(userJson) }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN')
    if (!botToken) throw new Error('TELEGRAM_BOT_TOKEN is not configured on the server')

    const { initData } = await req.json()
    if (!initData || typeof initData !== 'string') {
      throw new Error('Missing initData')
    }

    const result = await verifyTelegramInitData(initData, botToken)
    if (!result.valid) {
      return new Response(JSON.stringify({ error: `Invalid Telegram data: ${result.reason}` }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const tgUser = result.user
    const email = `tg${tgUser.id}@telegram.local`

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Does a profile with this telegram_id already exist?
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('telegram_id', tgUser.id)
      .maybeSingle()

    if (!existingProfile) {
      const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ')
      const { error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        email_confirm: true,
        password: crypto.randomUUID(),
        user_metadata: {
          full_name: fullName,
          telegram_id: String(tgUser.id),
          telegram_username: tgUser.username ?? null,
          avatar_url: tgUser.photo_url ?? null,
        },
      })
      // Ignore "already registered" race — the profile lookup above already
      // covers the common case; this guards concurrent first launches.
      if (createError && !createError.message.includes('already been registered')) {
        throw createError
      }
    }

    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    })
    if (linkError) throw linkError

    return new Response(
      JSON.stringify({
        email,
        token_hash: linkData.properties.hashed_token,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message ?? 'Unknown error' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
