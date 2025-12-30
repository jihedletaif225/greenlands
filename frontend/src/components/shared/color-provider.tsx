'use client'

import * as React from 'react'
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes'
import useColorStore from '@/hooks/use-color-store'



// This internal component can safely use the `useTheme` hook because it will
// always be rendered as a child of `NextThemesProvider`.
function ColorUpdater() {
  // Always use light theme
  const fixedTheme = 'light'
  const { color, updateCssVariables } = useColorStore(fixedTheme)

  React.useEffect(() => {
    updateCssVariables()
    // The `theme` dependency is implicitly handled by `useColorStore(theme)`,
    // which will provide a new `color` object on theme change, triggering the effect.
  }, [color, updateCssVariables])

  return null // This component only exists for its side-effects.
}


export function ColorProvider({
  children,

  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props} forcedTheme="light" enableSystem={false} attribute="class">

      <ColorUpdater />
      {children}
    </NextThemesProvider>
  )
}
