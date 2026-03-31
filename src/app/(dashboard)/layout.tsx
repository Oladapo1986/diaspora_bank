// app/dashboard/layout.tsx
'use client'

import { UserButton } from '@clerk/nextjs'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Send,
  History,
  Bell,
  Settings,
  Menu,
  X,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { CLERK_AVATAR_APPEARANCE } from '@/lib/clerk-appearance'

const NAV_ITEMS = [
  { name: 'Dashboard',     href: '/dashboard',                  icon: LayoutDashboard },
  { name: 'Send Money',    href: '/dashboard/transfer',         icon: Send },
  { name: 'Transactions',  href: '/dashboard/transactions',     icon: History },
  { name: 'Notifications', href: '/dashboard/notifications',    icon: Bell },
  { name: 'Settings',      href: '/dashboard/settings',         icon: Settings },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed top-0 left-0 z-50 h-full w-64 bg-white shadow-lg
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        <div className="flex flex-col h-full">

          <div className="flex items-center justify-between p-6 border-b">
            <Link href="/dashboard" className="flex items-center gap-2">
              <Wallet className="w-8 h-8 text-indigo-600" />
              <span className="text-xl font-bold text-gray-900">DiasporaBank</span>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {NAV_ITEMS.map(({ name, href, icon: Icon }) => (
              <Link
                key={name}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                  ${pathname === href
                    ? 'bg-indigo-50 text-indigo-600 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span>{name}</span>
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t">
            <div className="flex items-center gap-3">
              <UserButton appearance={CLERK_AVATAR_APPEARANCE} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">My Account</p>
                <p className="text-xs text-gray-500">Manage profile</p>
              </div>
            </div>
          </div>

        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="bg-white shadow-sm sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-4 ml-auto">
              <Link
                href="/dashboard/notifications"
                className="btn btn-ghost btn-circle"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}