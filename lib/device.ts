const DEVICE_TOKEN_KEY = 'sorteos-device-token'

export function getOrCreateDeviceToken(): string {
  if (typeof window === 'undefined') return 'ssr'
  try {
    let token = localStorage.getItem(DEVICE_TOKEN_KEY)
    if (!token) {
      token = crypto.randomUUID()
      localStorage.setItem(DEVICE_TOKEN_KEY, token)
    }
    return token
  } catch {
    return `temp-${Date.now()}`
  }
}

export function encodeRegistrationToken(deviceToken: string, eventId: string): string {
  return `${deviceToken}::e:${eventId}`
}

export function encodeUsernameKey(username: string, eventId: string): string {
  return `${username.trim().toLowerCase().replace(/\s+/g, '')}::e:${eventId}`
}

export function getDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'ssr'
  const parts = [
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency ?? 0,
  ]
  return btoa(parts.join('|')).slice(0, 64)
}
