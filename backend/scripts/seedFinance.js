import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { BankAccount } from '../models/BankAccount.js'
import { CategoryGroup } from '../models/CategoryGroup.js'
import { Expense } from '../models/Expense.js'
import { Income } from '../models/Income.js'
import { User } from '../models/User.js'

async function ensureCategoryRef(kind, userId, fallbackGroupName, fallbackCatName, fallbackSubName) {
  const groups = await CategoryGroup.find({ kind })
  for (const group of groups) {
    for (const cat of group.categories || []) {
      const sub = (cat.subcategories || []).find((s) => s && s._id)
      if (sub) {
        return { groupId: group._id, categoryId: cat._id, subcategoryId: sub._id }
      }
      if (cat._id) {
        const subId = new mongoose.Types.ObjectId()
        cat.subcategories = [{ _id: subId, name: fallbackSubName }]
        group.markModified('categories')
        await group.save()
        return { groupId: group._id, categoryId: cat._id, subcategoryId: subId }
      }
    }
  }

  let group = groups[0]
  const catId = new mongoose.Types.ObjectId()
  const subId = new mongoose.Types.ObjectId()
  if (!group) {
    group = await CategoryGroup.create({
      kind,
      name: fallbackGroupName,
      isUngrouped: false,
      categories: [
        {
          _id: catId,
          name: fallbackCatName,
          subcategories: [{ _id: subId, name: fallbackSubName }],
        },
      ],
      createdBy: userId,
    })
  } else {
    group.categories.push({
      _id: catId,
      name: fallbackCatName,
      subcategories: [{ _id: subId, name: fallbackSubName }],
    })
    group.markModified('categories')
    await group.save()
  }

  return { groupId: group._id, categoryId: catId, subcategoryId: subId }
}

async function seedFinance() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set in backend/.env')
  }

  await connectDB(process.env.MONGODB_URI)

  const user =
    (await User.findOne({ role: 'superadmin' }).lean()) ||
    (await User.findOne({ active: true }).lean())
  if (!user) {
    throw new Error('No user found in database. Run npm run seed:superadmin first.')
  }

  let bank = await BankAccount.findOne({ active: true }).lean()
  if (!bank) {
    bank = await BankAccount.create({
      bankName: 'HDFC Bank',
      nickname: 'Primary Current',
      createdBy: user._id,
    })
  }

  const incomeRef = await ensureCategoryRef(
    'income',
    user._id,
    'Operating Income',
    'Direct Sales',
    'General Sales'
  )
  const expenseRef = await ensureCategoryRef(
    'expenses',
    user._id,
    'Operating Expenses',
    'Office Expenses',
    'General Expense'
  )

  const sampleIncomes = [
    {
      amount: 12500,
      transactionDate: new Date('2026-12-30T10:30:00.000+05:30'),
      paymentMethod: 'bank_transfer',
      receivingBankAccount: bank._id,
      description: 'Website AMC retainer payment',
      paymentReference: 'NEFT-20261230-01',
    },
    {
      amount: 3500,
      transactionDate: new Date('2026-12-30T15:15:00.000+05:30'),
      paymentMethod: 'cash',
      receivingBankAccount: null,
      description: 'Counter walk-in service fee',
      paymentReference: '',
    },
    {
      amount: 8200,
      transactionDate: new Date('2026-12-31T11:20:00.000+05:30'),
      paymentMethod: 'upi',
      receivingBankAccount: bank._id,
      description: 'Monthly consulting installment',
      paymentReference: 'UPI-20261231-88',
    },
    {
      amount: 5000,
      transactionDate: new Date('2027-01-01T09:45:00.000+05:30'),
      paymentMethod: 'cash',
      receivingBankAccount: null,
      description: 'Opening day retail sales',
      paymentReference: '',
    },
  ]

  const sampleExpenses = [
    {
      amount: 4200,
      transactionDate: new Date('2026-12-30T13:00:00.000+05:30'),
      paymentMethod: 'bank_transfer',
      payingBankAccount: bank._id,
      description: 'Cloud hosting monthly bill',
      paymentReference: 'INV-CLD-1230',
    },
    {
      amount: 850,
      transactionDate: new Date('2026-12-30T17:10:00.000+05:30'),
      paymentMethod: 'cash',
      payingBankAccount: null,
      description: 'Office stationery & printing',
      paymentReference: '',
    },
    {
      amount: 2100,
      transactionDate: new Date('2026-12-31T14:40:00.000+05:30'),
      paymentMethod: 'upi',
      payingBankAccount: bank._id,
      description: 'Broadband & phone recharge',
      paymentReference: 'UPI-NET-1231',
    },
    {
      amount: 600,
      transactionDate: new Date('2026-12-31T18:00:00.000+05:30'),
      paymentMethod: 'cash',
      payingBankAccount: null,
      description: 'Team refreshments',
      paymentReference: '',
    },
    {
      amount: 1500,
      transactionDate: new Date('2027-01-01T10:10:00.000+05:30'),
      paymentMethod: 'cash',
      payingBankAccount: null,
      description: 'Local courier & conveyance',
      paymentReference: '',
    },
  ]

  let insertedIncomes = 0
  for (const item of sampleIncomes) {
    const exists = await Income.exists({
      description: item.description,
      transactionDate: item.transactionDate,
    })
    if (!exists) {
      await Income.create({
        ...item,
        categoryGroup: incomeRef.groupId,
        category: incomeRef.categoryId,
        subcategory: incomeRef.subcategoryId,
        productOrService: null,
        bdo: null,
        document: '',
        createdBy: user._id,
      })
      insertedIncomes += 1
    }
  }

  let insertedExpenses = 0
  for (const item of sampleExpenses) {
    const exists = await Expense.exists({
      description: item.description,
      transactionDate: item.transactionDate,
    })
    if (!exists) {
      await Expense.create({
        ...item,
        categoryGroup: expenseRef.groupId,
        category: expenseRef.categoryId,
        subcategory: expenseRef.subcategoryId,
        productOrService: null,
        bdo: null,
        document: '',
        createdBy: user._id,
      })
      insertedExpenses += 1
    }
  }

  console.info(
    `Seed complete: added ${insertedIncomes} income and ${insertedExpenses} expense entries (30-12-2026 to 01-01-2027).`
  )
}

seedFinance()
  .catch((error) => {
    console.error('Failed to seed finance data:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
