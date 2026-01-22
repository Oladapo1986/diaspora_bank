'use client'

import { useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { 
  Loader2, 
  ArrowUpRight, 
  ArrowDownRight,
  Search,
  Filter,
  Download
} from 'lucide-react'
import { formatCurrency, formatDate, getTransactionStatusColor } from '@/lib/utils'
import type { Transaction } from '@/types'

export default function TransactionsPage() {
  const { user } = useUser()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')

  useEffect(() => {
    fetchTransactions()
  }, [])

  useEffect(() => {
    filterTransactions()
  }, [searchTerm, filterStatus, transactions])

  const fetchTransactions = async () => {
    try {
      const res = await fetch('/api/transactions')
      const data = await res.json()
      setTransactions(data.transactions || [])
      setFilteredTransactions(data.transactions || [])
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterTransactions = () => {
    let filtered = [...transactions]

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(tx => 
        tx.recipient?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.recipient?.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.sender?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.sender?.email.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by status
    if (filterStatus !== 'ALL') {
      filtered = filtered.filter(tx => tx.status === filterStatus)
    }

    setFilteredTransactions(filtered)
  }

  const getTransactionType = (tx: Transaction) => {
    // This would need to compare with actual user ID from database
    // For now, we'll use clerk user ID matching
    return tx.fromUserId === user?.id ? 'SENT' : 'RECEIVED'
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
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
        <p className="text-gray-600 mt-1">
          View and manage your transaction history
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card bg-white">
          <div className="card-body">
            <h3 className="text-sm font-medium text-gray-600">Total Transactions</h3>
            <p className="text-3xl font-bold text-gray-900">{transactions.length}</p>
          </div>
        </div>
        
        <div className="card bg-white">
          <div className="card-body">
            <h3 className="text-sm font-medium text-gray-600">Completed</h3>
            <p className="text-3xl font-bold text-green-600">
              {transactions.filter(tx => tx.status === 'COMPLETED').length}
            </p>
          </div>
        </div>

        <div className="card bg-white">
          <div className="card-body">
            <h3 className="text-sm font-medium text-gray-600">Pending</h3>
            <p className="text-3xl font-bold text-yellow-600">
              {transactions.filter(tx => tx.status === 'PENDING' || tx.status === 'PROCESSING').length}
            </p>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="card bg-white">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="form-control flex-1">
              <div className="input-group">
                <span className="bg-gray-100">
                  <Search className="w-5 h-5 text-gray-500" />
                </span>
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  className="input input-bordered flex-1"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="form-control sm:w-48">
              <select
                className="select select-bordered"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="ALL">All Status</option>
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="PROCESSING">Processing</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>

            {/* Export Button */}
            <button className="btn btn-outline gap-2">
              <Download className="w-5 h-5" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card bg-white">
        <div className="card-body">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">
                {searchTerm || filterStatus !== 'ALL' 
                  ? 'No transactions match your filters'
                  : 'No transactions yet'
                }
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>To/From</th>
                    <th>Amount Sent</th>
                    <th>Amount Received</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((tx) => {
                    const type = getTransactionType(tx)
                    return (
                      <tr key={tx.id} className="hover">
                        <td>
                          <div className="flex items-center gap-2">
                            {type === 'SENT' ? (
                              <>
                                <ArrowUpRight className="w-5 h-5 text-red-500" />
                                <span className="font-medium text-red-600">Sent</span>
                              </>
                            ) : (
                              <>
                                <ArrowDownRight className="w-5 h-5 text-green-500" />
                                <span className="font-medium text-green-600">Received</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td>
                          <div>
                            <p className="font-medium">
                              {type === 'SENT' 
                                ? tx.recipient?.name 
                                : tx.sender?.name
                              }
                            </p>
                            <p className="text-xs text-gray-500">
                              {type === 'SENT' 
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
                            <p className="text-xs text-gray-500">{tx.fromCurrency}</p>
                          </div>
                        </td>
                        <td>
                          <div>
                            <p className="font-medium">
                              {formatCurrency(tx.toAmount, tx.toCurrency)}
                            </p>
                            <p className="text-xs text-gray-500">{tx.toCurrency}</p>
                          </div>
                        </td>
                        <td>
                          <p className="text-sm">
                            {formatCurrency(tx.feeAmount, tx.feeCurrency)}
                          </p>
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
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}