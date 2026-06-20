import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MyPlan - Modern Task & Status Manager',
  description: 'Manage your daily tasks with highly customizable statuses and statuses priority levels.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
