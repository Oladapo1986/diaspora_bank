'use client'

import { useEffect, useState } from 'react'
import { Users, TrendingUp, DollarSign, Activity, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function AdminOverviewPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTransactions: 0,
    totalVolume: 0,
    activeUsers: 0,
  })
  const [recentTransactions, setRecentTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminData()
  }, [])

  const fetchAdminData = async () => {
    try {
      // Fetch transactions
      const txRes = await fetch('/api/admin/transactions')
      if (txRes.ok) {
        const txData = await txRes.json()
        const transactions = txData.transactions || []
        
        setRecentTransactions(transactions.slice(0, 10))
        
        // Calculate stats
        const totalVolume = transactions.reduce((sum: number, tx: any) => 
          sum + parseFloat(tx.fromAmount || 0), 0
        )
        
        setStats({
          totalUsers: 0, // Will implement
          totalTransactions: transactions.length,
          totalVolume,
          activeUsers: 0,
        })
      }
    } catch (error) {
      console.error('Failed to fetch admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Overview</h1>
        <p className="text-gray-600 mt-1">
          Monitor platform activity and key metrics
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total Users</p>
                <p className="text-3xl font-bold mt-1">{stats.totalUsers}</p>
              </div>
              <Users className="w-12 h-12 opacity-80" />
            </div>
            <div className="flex items-center gap-2 mt-2 text-sm">
              <ArrowUpRight className="w-4 h-4" />
              <span>+12% from last month</span>
            </div>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Total Transactions</p>
                <p className="text-3xl font-bold mt-1">{stats.totalTransactions}</p>
              </div>
              <TrendingUp className="w-12 h-12 opacity-80" />
            </div>
            <div className="flex items-center gap-2 mt-2 text-sm">
              <ArrowUpRight className="w-4 h-4" />
              <span>+24% from last month</span>
            </div>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Total Volume</p>
                <p className="text-3xl font-bold mt-1">
                  {formatCurrency(stats.totalVolume, 'USD')}
                </p>
              </div>
              <DollarSign className="w-12 h-12 opacity-80" />
            </div>
            <div className="flex items-center gap-2 mt-2 text-sm">
              <ArrowUpRight className="w-4 h-4" />
              <span>+18% from last month</span>
            </div>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Active Users</p>
                <p className="text-3xl font-bold mt-1">{stats.activeUsers}</p>
              </div>
              <Activity className="w-12 h-12 opacity-80" />
            </div>
            <div className="flex items-center gap-2 mt-2 text-sm">
              <ArrowUpRight className="w-4 h-4" />
              <span>+8% from last month</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card bg-white">
        <div className="card-body">
          <h2 className="card-title text-xl mb-4">Recent Transactions</h2>
          
          {recentTransactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No transactions yet
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover">
                      <td className="font-mono text-xs">{tx.id.slice(0, 8)}...</td>
                      <td>
                        <div>
                          <p className="font-medium">{tx.sender?.name}</p>
                          <p className="text-xs text-gray-500">{tx.sender?.email}</p>
                        </div>
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">{tx.recipient?.name}</p>
                          <p className="text-xs text-gray-500">{tx.recipient?.email}</p>
                        </div>
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">
                            {formatCurrency(tx.fromAmount, tx.fromCurrency)}
                          </p>
                          <p className="text-xs text-gray-500">
                            → {formatCurrency(tx.toAmount, tx.toCurrency)}
                          </p>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-success">{tx.status}</span>
                      </td>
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