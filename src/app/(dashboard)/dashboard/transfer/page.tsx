'use client'

import React, { useState, useEffect } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { 
  Send, 
  Loader2, 
  ArrowRight, 
  Info,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { formatCurrency, generateIdempotencyKey } from '@/lib/utils'
import type { TransferPreview, Currency } from '@/types'

export default function TransferPage() {
  const { user } = useUser()
  const router = useRouter()
  
  const [formData, setFormData] = useState({
    recipientEmail: '',
    fromCurrency: 'USD' as Currency,
    toCurrency: 'NGN' as Currency,
    amount: '',
  })
  
  const [preview, setPreview] = useState<TransferPreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const currencies: Currency[] = ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'AED', 'NGN']

  // Fetch preview when amount or currencies change
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.amount && parseFloat(formData.amount) > 0) {
        fetchPreview()
      } else {
        setPreview(null)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [formData.amount, formData.fromCurrency, formData.toCurrency])

  const fetchPreview = async () => {
    setLoading(true)
    setError('')
    
    try {
      const params = new URLSearchParams({
        fromCurrency: formData.fromCurrency,
        toCurrency: formData.toCurrency,
        amount: formData.amount,
      })
      
      const res = await fetch(`/api/transfer?${params}`)
      const data = await res.json()
      
      if (res.ok) {
        setPreview(data)
      } else {
        setError(data.error || 'Failed to fetch preview')
      }
    } catch (err) {
      setError('Failed to calculate conversion')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSending(true)

    try {
      const res = await fetch('/api/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
          idempotencyKey: generateIdempotencyKey(),
        }),
      })

      const data = await res.json()

      if (res.ok) {
        setSuccess(true)
        setTimeout(() => {
          router.push('/dashboard/transactions')
        }, 2000)
      } else {
        setError(data.error || 'Transfer failed')
      }
    } catch (err) {
      setError('Failed to process transfer')
    } finally {
      setSending(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card bg-white">
          <div className="card-body text-center py-12">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Transfer Successful!
            </h2>
            <p className="text-gray-600 mb-4">
              Your money is on its way. Redirecting to transactions...
            </p>
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Send Money</h1>
        <p className="text-gray-600 mt-1">
          Transfer money instantly with transparent fees
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Transfer Form */}
        <div className="lg:col-span-2">
          <div className="card bg-white">
            <div className="card-body">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Recipient Email */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-medium">Recipient Email</span>
                  </label>
                  <input
                    type="email"
                    placeholder="recipient@example.com"
                    className="input input-bordered"
                    value={formData.recipientEmail}
                    onChange={(e) => handleInputChange('recipientEmail', e.target.value)}
                    required
                    disabled={sending}
                  />
                  <label className="label">
                    <span className="label-text-alt text-gray-500">
                      Enter the email of the person you want to send money to
                    </span>
                  </label>
                </div>

                {/* Amount and Currency */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-medium">You Send</span>
                    </label>
                    <div className="join">
                      <input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        min="0.01"
                        className="input input-bordered join-item flex-1"
                        value={formData.amount}
                        onChange={(e) => handleInputChange('amount', e.target.value)}
                        required
                        disabled={sending}
                      />
                      <select
                        className="select select-bordered join-item"
                        value={formData.fromCurrency}
                        onChange={(e) => handleInputChange('fromCurrency', e.target.value)}
                        disabled={sending}
                      >
                        {currencies.map(curr => (
                          <option key={curr} value={curr}>{curr}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-medium">They Receive</span>
                    </label>
                    <div className="join">
                      <input
                        type="text"
                        className="input input-bordered join-item flex-1"
                        value={preview ? preview.toAmount.toFixed(2) : '0.00'}
                        disabled
                      />
                      <select
                        className="select select-bordered join-item"
                        value={formData.toCurrency}
                        onChange={(e) => handleInputChange('toCurrency', e.target.value)}
                        disabled={sending}
                      >
                        {currencies.map(curr => (
                          <option key={curr} value={curr}>{curr}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="alert alert-error">
                    <AlertCircle className="w-5 h-5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn btn-primary w-full"
                  disabled={!preview || sending || loading}
                >
                  {sending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Send Money
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Transfer Preview */}
        <div className="lg:col-span-1">
          <div className="card bg-white sticky top-24">
            <div className="card-body">
              <h3 className="card-title text-lg mb-4">Transfer Details</h3>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                </div>
              ) : preview ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Send Amount</span>
                    <span className="font-medium">
                      {formatCurrency(preview.fromAmount, preview.fromCurrency)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Transfer Fee</span>
                    <span className="font-medium">
                      {formatCurrency(preview.fee, preview.fromCurrency)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Exchange Rate</span>
                    <span className="font-medium">
                      1 {preview.fromCurrency} = {preview.effectiveRate.toFixed(4)} {preview.toCurrency}
                    </span>
                  </div>

                  <div className="divider my-2"></div>

                  <div className="flex justify-between">
                    <span className="font-medium text-gray-900">Total Debit</span>
                    <span className="font-bold text-lg text-gray-900">
                      {formatCurrency(preview.totalDebit, preview.fromCurrency)}
                    </span>
                  </div>

                  <div className="bg-green-50 p-3 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700">Recipient Gets</span>
                      <span className="font-bold text-lg text-green-600">
                        {formatCurrency(preview.recipientReceives, preview.toCurrency)}
                      </span>
                    </div>
                  </div>

                  <div className="alert alert-info">
                    <Info className="w-4 h-4" />
                    <div className="text-xs">
                      <p>Transfer will arrive instantly</p>
                      <p className="text-gray-600">Spread: {preview.breakdown.spread}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 text-sm">
                  Enter an amount to see transfer details
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}