import { PrismaClient, Currency, KYCStatus, UserRole, FeeType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Clear existing data
  await prisma.auditLog.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.ledgerEntry.deleteMany()
  await prisma.transaction.deleteMany()
  await prisma.pendingTransfer.deleteMany()
  await prisma.wallet.deleteMany()
  await prisma.user.deleteMany()
  await prisma.fXRate.deleteMany()
  await prisma.feeConfig.deleteMany()
  await prisma.kYCLimit.deleteMany()

  console.log('✅ Cleared existing data')

  // Create KYC Limits
  await prisma.kYCLimit.createMany({
    data: [
      {
        kycStatus: KYCStatus.UNVERIFIED,
        dailyLimit: 100,
        monthlyLimit: 500,
      },
      {
        kycStatus: KYCStatus.BASIC,
        dailyLimit: 1000,
        monthlyLimit: 10000,
      },
      {
        kycStatus: KYCStatus.FULLY_VERIFIED,
        dailyLimit: 50000,
        monthlyLimit: 500000,
      },
    ],
  })

  console.log('✅ Created KYC limits')

  // Create FX Rates
  const fxPairs = [
    { from: Currency.USD, to: Currency.NGN, rate: 1580 },
    { from: Currency.USD, to: Currency.GBP, rate: 0.79 },
    { from: Currency.USD, to: Currency.EUR, rate: 0.92 },
    { from: Currency.GBP, to: Currency.NGN, rate: 2000 },
    { from: Currency.GBP, to: Currency.USD, rate: 1.27 },
    { from: Currency.EUR, to: Currency.NGN, rate: 1710 },
    { from: Currency.EUR, to: Currency.USD, rate: 1.09 },
    { from: Currency.CAD, to: Currency.NGN, rate: 1165 },
    { from: Currency.AUD, to: Currency.NGN, rate: 1032 },
    { from: Currency.AED, to: Currency.NGN, rate: 430 },
  ]

  for (const pair of fxPairs) {
    await prisma.fXRate.create({
      data: {
        fromCurrency: pair.from,
        toCurrency: pair.to,
        rate: pair.rate,
        spread: 0.015, // 1.5% spread
      },
    })
  }

  console.log('✅ Created FX rates')

  // Create Fee Configurations
  await prisma.feeConfig.createMany({
    data: [
      {
        name: 'Standard Transfer Fee',
        feeType: FeeType.FLAT_FEE,
        flatFee: 2.50,
        currency: Currency.USD,
        isActive: true,
      },
      {
        name: 'Percentage Transfer Fee',
        feeType: FeeType.PERCENTAGE_FEE,
        percentageFee: 0.005, // 0.5%
        minFee: 1.00,
        maxFee: 50.00,
        currency: Currency.USD,
        isActive: false,
      },
    ],
  })

  console.log('✅ Created fee configurations')

  // Create Demo Users
  const user1 = await prisma.user.create({
    data: {
      email: 'john.doe@example.com',
      name: 'John Doe',
      kycStatus: KYCStatus.FULLY_VERIFIED,
      role: UserRole.USER,
    },
  })

  const user2 = await prisma.user.create({
    data: {
      email: 'ada.okafor@example.com',
      name: 'Ada Okafor',
      kycStatus: KYCStatus.BASIC,
      role: UserRole.USER,
    },
  })

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@diasporabank.com',
      name: 'Admin User',
      kycStatus: KYCStatus.FULLY_VERIFIED,
      role: UserRole.ADMIN,
    },
  })

  console.log('✅ Created demo users')

  // Create Wallets for each user
  const currencies = Object.values(Currency)
  const users = [user1, user2, adminUser]

  for (const user of users) {
    for (const currency of currencies) {
      const balance = currency === Currency.USD ? 5000 :
                     currency === Currency.GBP ? 3000 :
                     currency === Currency.EUR ? 3500 :
                     currency === Currency.NGN ? 2500000 :
                     1000

      await prisma.wallet.create({
        data: {
          userId: user.id,
          currency,
          balance,
        },
      })
    }
  }

  console.log('✅ Created wallets')

  // Create sample transaction
  const transaction = await prisma.transaction.create({
    data: {
      idempotencyKey: `idem_${Date.now()}_seed`,
      fromUserId: user1.id,
      toUserId: user2.id,
      fromCurrency: Currency.USD,
      toCurrency: Currency.NGN,
      fromAmount: 100,
      toAmount: 158000,
      fxRate: 1580,
      feeAmount: 2.50,
      feeCurrency: Currency.USD,
      feeType: FeeType.FLAT_FEE,
      status: 'COMPLETED',
      description: 'Test transfer',
      completedAt: new Date(),
    },
  })

  // Create ledger entries for the transaction
  await prisma.ledgerEntry.createMany({
    data: [
      {
        transactionId: transaction.id,
        userId: user1.id,
        currency: Currency.USD,
        entryType: 'DEBIT',
        amount: 102.50, // 100 + 2.50 fee
        balanceBefore: 5000,
        balanceAfter: 4897.50,
        description: 'Transfer to Ada Okafor',
      },
      {
        transactionId: transaction.id,
        userId: user2.id,
        currency: Currency.NGN,
        entryType: 'CREDIT',
        amount: 158000,
        balanceBefore: 2500000,
        balanceAfter: 2658000,
        description: 'Transfer from John Doe',
      },
    ],
  })

  console.log('✅ Created sample transaction and ledger entries')

  // Create notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: user1.id,
        type: 'TRANSFER_SENT',
        title: 'Transfer Sent',
        message: 'You sent $100.00 to Ada Okafor',
        isRead: false,
      },
      {
        userId: user2.id,
        type: 'TRANSFER_RECEIVED',
        title: 'Money Received',
        message: 'You received ₦158,000.00 from John Doe',
        isRead: false,
      },
    ],
  })

  console.log('✅ Created notifications')

  console.log('🎉 Database seed completed successfully!')
  console.log('\n📧 Demo Accounts:')
  console.log('   User 1: john.doe@example.com')
  console.log('   User 2: ada.okafor@example.com')
  console.log('   Admin:  admin@diasporabank.com')
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })