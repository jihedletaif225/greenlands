
export default function RootLayout({
  children,
}: Readonly<{ 
  children: React.ReactNode;
}>) {
  return (
    <div className='flex flex-col min-h-screen'>
      <main className='flex-1 flex flex-col p-4'>{children}</main>
    </div>
  );
}
