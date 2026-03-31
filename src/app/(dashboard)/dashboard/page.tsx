'use client'

import { useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import Link from 'next/link'
import { 
  Send, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  Loader2,
  DollarSign,
  Wallet as WalletIcon
} from 'lucide-react'
import { formatCurrency, getCurrencySymbol, formatDate, getTransactionStatusColor } from '@/lib/utils'
import type { WalletSummary, Transaction } from '@/types'

export default function DashboardPage() {
  const { user } = useUser()
  const [walletSummary, setWalletSummary] = useState<WalletSummary | null>(null)
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      // Fetch wallets
      const walletsRes = await fetch('/api/wallets')
      const walletsData = await walletsRes.json()
      setWalletSummary(walletsData)

      // Fetch recent transactions
      const txRes = await fetch('/api/transactions')
      const txData = await txRes.json()
      setRecentTransactions(txData.transactions.slice(0, 5))
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.firstName || 'User'}!
        </h1>
        <p className="text-gray-600 mt-1">
          Here&apos;s what&apos;s happening with your account today.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link href="/dashboard/transfer">
          <div className="card bg-gradient-to-br from-indigo-500 to-indigo-600 text-white hover:shadow-lg transition-shadow cursor-pointer">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Send Money</h3>
                  <p className="text-indigo-100 text-sm">Transfer to anyone</p>
                </div>
                <Send className="w-8 h-8 opacity-80" />
              </div>
            </div>
          </div>
        </Link>

        <div className="card bg-white hover:shadow-lg transition-shadow">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Total Balance</h3>
                <p className="text-2xl font-bold text-indigo-600 mt-1">
                  {formatCurrency(walletSummary?.totalValueUSD || 0, 'USD')}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-500" />
            </div>
          </div>
        </div>

        <div className="card bg-white hover:shadow-lg transition-shadow">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Currencies</h3>
                <p className="text-2xl font-bold text-gray-700 mt-1">
                  {walletSummary?.totalWallets || 0}
                </p>
              </div>
              <WalletIcon className="w-8 h-8 text-blue-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Wallets Overview */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-title text-xl">Your Wallets</h2>
            <Link href="/dashboard/wallets" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
              View All
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {walletSummary?.wallets.map((wallet) => (
              <div 
                key={wallet.currency}
                className="p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl">{getCurrencySymbol(wallet.currency)}</span>
                  <span className="badge badge-ghost">{wallet.currency}</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {wallet.balance.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="text-xs text-gray-500 mt-1">{wallet.currency}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-title text-xl">Recent Transactions</h2>
            <Link href="/dashboard/transactions" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
              View All
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No transactions yet</p>
              <Link href="/dashboard/transfer">
                <button className="btn btn-primary btn-sm mt-3">Send Your First Transfer</button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>To/From</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover">
                      <td>
                        <div className="flex items-center gap-2">
                          {tx.fromUserId === user?.id ? (
                            <ArrowUpRight className="w-4 h-4 text-red-500" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4 text-green-500" />
                          )}
                          <span className="font-medium">
                            {tx.fromUserId === user?.id ? 'Sent' : 'Received'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">
                            {tx.fromUserId === user?.id 
                              ? tx.recipient?.name 
                              : tx.sender?.name
                            }
                          </p>
                          <p className="text-xs text-gray-500">
                            {tx.fromUserId === user?.id 
                              ? tx.recipient?.email 
                              : tx.sender?.email
                            }
                          </p>
                        </div>
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">
                            {formatCurrency(tx.fromAmount, tx.fromCurrency)}
                          </p>
                          {tx.fromCurrency !== tx.toCurrency && (
                            <p className="text-xs text-gray-500">
                              → {formatCurrency(tx.toAmount, tx.toCurrency)}
                            </p>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${getTransactionStatusColor(tx.status)}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="text-sm text-gray-600">
                        {formatDate(tx.createdAt)}
                      </td>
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