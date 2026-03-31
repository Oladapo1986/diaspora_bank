import { Currency, KYCStatus, UserRole, TransactionStatus, EntryType, FeeType } from '@prisma/client'

// User Types
export interface User {
  id: string
  email: string
  clerkId?: string | null
  name: string
  kycStatus: KYCStatus
  role: UserRole
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// Wallet Types
export interface Wallet {
  id: string
  userId: string
  currency: Currency
  balance: number
  createdAt: Date
  updatedAt: Date
}

export interface WalletSummary {
  wallets: {
    currency: Currency
    balance: number
    formattedBalance: string
  }[]
  totalValueUSD: number
  totalWallets: number
}

// Transaction Types
export interface Transaction {
  id: string
  idempotencyKey: string
  fromUserId: string
  toUserId: string
  fromCurrency: Currency
  toCurrency: Currency
  fromAmount: number
  toAmount: number
  fxRate: number
  feeAmount: number
  feeCurrency: Currency
  feeType: FeeType
  status: TransactionStatus
  description?: string | null
  createdAt: Date
  completedAt?: Date | null
  sender?: {
    id: string
    name: string
    email: string
  }
  recipient?: {
    id: string
    name: string
    email: string
  }
}

export interface PendingTransfer {
  id: string
  senderUserId: string
  recipientEmail: string
  currency: Currency
  amount: number
  status: string
  claimedAt?: Date | null
  createdAt: Date
  expiresAt: Date
  sender?: {
    id: string
    email: string
    name: string
  }
}

// FX Types
export interface FXRate {
  fromCurrency: Currency
  toCurrency: Currency
  rate: number
  spread: number
  effectiveRate: number
}

export interface TransferPreview {
  fromCurrency: Currency
  toCurrency: Currency
  fromAmount: number
  toAmount: number
  rate: number
  spread: number
  effectiveRate: number
  fee: number
  feeType: string
  totalDebit: number
  recipientReceives: number
  breakdown: {
    sendAmount: number
    fxRate: number
    spread: string
    fee: number
    total: number
  }
}

// Notification Types
export interface Notification {
  id: string
  userId: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: Date
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// Form Types
export interface TransferFormData {
  recipientEmail: string
  fromCurrency: Currency
  toCurrency: Currency
  amount: string
}

export interface UserFormData {
  name: string
  email: string
  kycStatus: KYCStatus
}

// Dashboard Types
export interface DashboardStats {
  totalBalance: number
  recentTransactions: Transaction[]
  pendingTransfers: number
  unreadNotifications: number
}

// Export Prisma enums for convenience
export { Currency, KYCStatus, UserRole, TransactionStatus, EntryType, FeeType }