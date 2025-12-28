// Account layout
// Note: Authentication protection is handled by middleware.ts
// This layout only needs to exist for structure, not auth checking

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Middleware already ensures user is authenticated before reaching here
  // If you need user data in this layout, use: const user = await getSession()
  return <>{children}</>
}