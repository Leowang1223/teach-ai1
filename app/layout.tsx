import '../src/globals.css'
import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Chinese Learning',
  description: 'Practice Chinese with English UI',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Force English locale - next-intl will handle the configuration
  const messages = await getMessages();
  
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <NextIntlClientProvider messages={messages} locale="en">
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
