'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import type { Organization } from '@/lib/types'

type ThemeValue = {
  organization: Organization | null
  primary: string
  secondary: string
  logoUrl: string | null
  bannerUrl: string | null
  backgroundImage: string | null
}

const ThemeContext = createContext<ThemeValue>({
  organization: null,
  primary: '#0ea5e9',
  secondary: '#0369a1',
  logoUrl: null,
  bannerUrl: null,
  backgroundImage: null,
})

export function ThemeProvider({
  organization,
  children,
}: {
  organization?: Organization | null
  children: ReactNode
}) {
  const value = useMemo<ThemeValue>(
    () => ({
      organization: organization ?? null,
      primary: organization?.primary_color || '#0ea5e9',
      secondary: organization?.secondary_color || '#0369a1',
      logoUrl: organization?.logo_url ?? null,
      bannerUrl: organization?.banner_url ?? null,
      backgroundImage: organization?.background_image ?? null,
    }),
    [organization],
  )

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--org-primary', value.primary)
    root.style.setProperty('--org-secondary', value.secondary)
    if (value.backgroundImage) {
      root.style.setProperty('--org-bg-image', `url(${value.backgroundImage})`)
    } else {
      root.style.setProperty('--org-bg-image', 'none')
    }
  }, [value.primary, value.secondary, value.backgroundImage])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useOrgTheme() {
  return useContext(ThemeContext)
}
