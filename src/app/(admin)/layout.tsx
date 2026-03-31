// layout.tsx
'use client'

import { UserButton } from '@clerk/nextjs'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, TrendingUp, Settings, Menu, X, Shield, DollarSign } from 'lucide-react'
import { useState } from 'react'

const NAV_ITEMS = [
  { name: 'Overview',     href: '/admin',              icon: LayoutDashboard },
  { name: 'Users',        href: '/admin/users',        icon: Users },
  { name: 'Transactions', href: '/admin/transactions', icon: TrendingUp },
  { name: 'FX Rates',     href: '/admin/fx-rates',     icon: DollarSign },
  { name: 'Settings',     href: '/admin/settings',     icon: Settings },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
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
        fixed top-0 left-0 z-50 h-full w-64 bg-gradient-to-b from-indigo-900 to-indigo-800
        shadow-lg transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-6 border-b border-indigo-700">
            <Link href="/admin" className="flex items-center gap-2">
              <Shield className="w-8 h-8 text-yellow-400" />
              <div>
                <span className="text-xl font-bold text-white block">Admin Panel</span>
                <span className="text-xs text-indigo-300">DiasporaBank</span>
              </div>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white">
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {NAV_ITEMS.map(({ name, href, icon: Icon }) => (
              <Link
                key={name}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                  ${pathname === href
                    ? 'bg-indigo-700 text-white font-medium'
                    : 'text-indigo-100 hover:bg-indigo-700/50'
                  }`}
              >
                <Icon className="w-5 h-5" />
                <span>{name}</span>
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t border-indigo-700">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-indigo-100 hover:bg-indigo-700/50 transition-colors"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>User Dashboard</span>
            </Link>
          </div>

          <div className="p-4 border-t border-indigo-700">
            <div className="flex items-center gap-3">
              <UserButton appearance={{ elements: { avatarBox: 'w-10 h-10' } }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">Admin Account</p>
                <p className="text-xs text-indigo-300">Full Access</p>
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
              <div className="badge badge-warning gap-2">
                <Shield className="w-3 h-3" />
                Admin Mode
              </div>
            </div>
          </div>
        </header>
        <main className="p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}