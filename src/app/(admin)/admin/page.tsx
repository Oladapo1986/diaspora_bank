// page.tsx
'use client'

import { useEffect, useState } from 'react'
import { TrendingUp, DollarSign } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'

// --- Types ---
interface Transaction {
  id: string
  fromAmount: string
  fromCurrency: string
  toAmount: string
  toCurrency: string
  status: string
  createdAt: string
  sender?: { name: string; email: string }
  recipient?: { name: string; email: string }
}

interface AdminStats {
  totalTransactions: number
  totalVolume: number
}

// --- Data fetching (separated from rendering) ---
async function fetchTransactions(): Promise<Transaction[]> {
  const res = await fetch('/api/admin/transactions')
  if (!res.ok) throw new Error('Failed to fetch transactions')
  const data = await res.json()
  return data.transactions ?? []
}

function computeStats(transactions: Transaction[]): AdminStats {
  return {
    totalTransactions: transactions.length,
    totalVolume: transactions.reduce((sum, tx) => sum + parseFloat(tx.fromAmount ?? '0'), 0),
  }
}

// --- Stat card (extracted component) ---
interface StatCardProps {
  label: string
  value: string | number
  icon: React.ReactNode
  colorClass: string
  subColorClass: string
}

function StatCard({ label, value, icon, colorClass, subColorClass }: StatCardProps) {
  return (
    <div className={`card ${colorClass} text-white`}>
      <div className="card-body">
        <div className="flex items-center justify-between">
          <div>
            <p className={`${subColorClass} text-sm`}>{label}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
          </div>
          {icon}
        </div>
      </div>
    </div>
  )
}

// --- Page ---
export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats>({ totalTransactions: 0, totalVolume: 0 })
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchTransactions()
      .then((transactions) => {
        setRecentTransactions(transactions.slice(0, 10))
        setStats(computeStats(transactions))
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (error) {
    return (
      <div className="text-center py-16 text-red-500">
        <p className="font-medium">Failed to load admin data</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Overview</h1>
        <p className="text-gray-600 mt-1">Monitor platform activity and key metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Transactions"
          value={loading ? '—' : stats.totalTransactions}
          icon={<TrendingUp className="w-12 h-12 opacity-80" />}
          colorClass="bg-gradient-to-br from-green-500 to-green-600"
          subColorClass="text-green-100"
        />
        <StatCard
          label="Total Volume"
          value={loading ? '—' : formatCurrency(stats.totalVolume, 'USD')}
          icon={<DollarSign className="w-12 h-12 opacity-80" />}
          colorClass="bg-gradient-to-br from-purple-500 to-purple-600"
          subColorClass="text-purple-100"
        />
      </div>

      <div className="card bg-white">
        <div className="card-body">
          <h2 className="card-title text-xl mb-4">Recent Transactions</h2>
          {loading ? (
            <div className="text-center py-8 text-gray-400">Loading...</div>
          ) : recentTransactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No transactions yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th><th>From</th><th>To</th><th>Amount</th><th>Status</th><th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover">
                      <td className="font-mono text-xs">{tx.id.slice(0, 8)}…</td>
                      <td>
                        <p className="font-medium">{tx.sender?.name}</p>
                        <p className="text-xs text-gray-500">{tx.sender?.email}</p>
                      </td>
                      <td>
                        <p className="font-medium">{tx.recipient?.name}</p>
                        <p className="text-xs text-gray-500">{tx.recipient?.email}</p>
                      </td>
                      <td>
                        <p className="font-medium">{formatCurrency(tx.fromAmount, tx.fromCurrency)}</p>
                        <p className="text-xs text-gray-500">→ {formatCurrency(tx.toAmount, tx.toCurrency)}</p>
                      </td>
                      <td><span className="badge badge-success">{tx.status}</span></td>
                      <td className="text-sm">{formatDate(tx.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}