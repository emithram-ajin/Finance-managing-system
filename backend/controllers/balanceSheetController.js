import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import {
  formatDisplayDate,
  getTodayIST,
  isValidDateKey,
  shiftDateKey,
  toDateKeyIST,
} from '../lib/dateIST.js'
import { CategoryGroup } from '../models/CategoryGroup.js'
import { DailyCloseout } from '../models/DailyCloseout.js'
import { Expense } from '../models/Expense.js'
import { ExpenseRefund } from '../models/ExpenseRefund.js'
import { Income } from '../models/Income.js'

const PAYMENT_LABELS = {
  cash: 'Cash',
  upi: 'UPI',
  bank_transfer: 'Bank Transfer',
  card: 'Card',
  cheque: 'Cheque',
}

function roundMoney(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100
}

function ensureConnected(response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Balance sheet is unavailable until the database is connected.',
    })
    return false
  }
  return true
}

function formatCloseout(doc) {
  if (!doc) return null
  return {
    date: doc.date,
    status: doc.status,
    isClosed: doc.status === 'closed',
    openingBalance: roundMoney(doc.openingBalance),
    incomeTotal: roundMoney(doc.incomeTotal),
    expenseTotal: roundMoney(doc.expenseTotal),
    refundTotal: roundMoney(doc.refundTotal),
    difference: roundMoney(doc.difference),
    closingBalance: roundMoney(doc.closingBalance),
    cashClosingBalance: roundMoney(doc.cashClosingBalance),
    bankClosingBalance: roundMoney(doc.bankClosingBalance),
    entryCount: doc.entryCount || 0,
    note: doc.note || '',
    closedByName: doc.closedByName || '',
    closedAt: doc.closedAt ? new Date(doc.closedAt).toISOString() : null,
    reopenedByName: doc.reopenedByName || '',
    reopenedAt: doc.reopenedAt ? new Date(doc.reopenedAt).toISOString() : null,
    reopenReason: doc.reopenReason || '',
  }
}

async function buildCategoryNameMap() {
  const groups = await CategoryGroup.find({}).lean()
  const map = new Map()
  for (const group of groups) {
    for (const cat of group.categories || []) {
      map.set(String(cat._id), cat.name)
    }
  }
  return map
}

async function computeDailySnapshot(dateKey) {
  const [incomes, expenses, refunds] = await Promise.all([
    Income.find({}).sort({ transactionDate: -1, createdAt: -1 }).lean(),
    Expense.find({}).sort({ transactionDate: -1, createdAt: -1 }).lean(),
    ExpenseRefund.find({}).sort({ transactionDate: -1, createdAt: -1 }).lean(),
  ])

  let openingBalance = 0
  let cashOpening = 0
  let bankOpening = 0

  let dayIncomeTotal = 0
  let dayExpenseTotal = 0
  let dayRefundTotal = 0

  let cashDayNet = 0
  let bankDayNet = 0

  const dayIncomes = []
  const dayExpenses = []
  const dayRefunds = []
  const countByDate = new Map()

  const bumpCount = (dk) => {
    if (!dk) return
    countByDate.set(dk, (countByDate.get(dk) || 0) + 1)
  }

  for (const inc of incomes) {
    const dk = toDateKeyIST(inc.transactionDate)
    const amt = Number(inc.amount) || 0
    const isCash = inc.paymentMethod === 'cash'
    bumpCount(dk)
    if (dk < dateKey) {
      openingBalance += amt
      if (isCash) cashOpening += amt
      else bankOpening += amt
    } else if (dk === dateKey) {
      dayIncomeTotal += amt
      if (isCash) cashDayNet += amt
      else bankDayNet += amt
      dayIncomes.push(inc)
    }
  }

  for (const exp of expenses) {
    const dk = toDateKeyIST(exp.transactionDate)
    const amt = Number(exp.amount) || 0
    const isCash = exp.paymentMethod === 'cash'
    bumpCount(dk)
    if (dk < dateKey) {
      openingBalance -= amt
      if (isCash) cashOpening -= amt
      else bankOpening -= amt
    } else if (dk === dateKey) {
      dayExpenseTotal += amt
      if (isCash) cashDayNet -= amt
      else bankDayNet -= amt
      dayExpenses.push(exp)
    }
  }

  for (const ref of refunds) {
    const dk = toDateKeyIST(ref.transactionDate)
    const amt = Number(ref.refundAmount) || 0
    const isCash = ref.paymentMethod === 'cash'
    bumpCount(dk)
    if (dk < dateKey) {
      openingBalance -= amt
      if (isCash) cashOpening -= amt
      else bankOpening -= amt
    } else if (dk === dateKey) {
      dayRefundTotal += amt
      if (isCash) cashDayNet -= amt
      else bankDayNet -= amt
      dayRefunds.push(ref)
    }
  }

  const difference = roundMoney(dayIncomeTotal - dayExpenseTotal - dayRefundTotal)
  const closingBalance = roundMoney(openingBalance + difference)
  const cashClosingBalance = roundMoney(cashOpening + cashDayNet)
  const bankClosingBalance = roundMoney(bankOpening + bankDayNet)

  return {
    summary: {
      openingBalance: roundMoney(openingBalance),
      incomeTotal: roundMoney(dayIncomeTotal),
      expenseTotal: roundMoney(dayExpenseTotal),
      refundTotal: roundMoney(dayRefundTotal),
      difference,
      closingBalance,
      cashOpeningBalance: roundMoney(cashOpening),
      cashDayNet: roundMoney(cashDayNet),
      cashClosingBalance,
      bankOpeningBalance: roundMoney(bankOpening),
      bankDayNet: roundMoney(bankDayNet),
      bankClosingBalance,
      entryCount: dayIncomes.length + dayExpenses.length + dayRefunds.length,
    },
    dayIncomes,
    dayExpenses,
    dayRefunds,
    countByDate,
  }
}

export async function getDailyBalanceSheet(request, response) {
  if (!ensureConnected(response)) return

  const requestedDate =
    typeof request.query.date === 'string' && request.query.date.trim()
      ? request.query.date.trim()
      : getTodayIST()

  if (!isValidDateKey(requestedDate)) {
    response.status(400).json({ message: 'Provide a valid date in YYYY-MM-DD format.' })
    return
  }

  const weekDateKeys = []
  for (let offset = -3; offset <= 3; offset += 1) {
    weekDateKeys.push(shiftDateKey(requestedDate, offset))
  }

  const [snapshot, closeouts, categoryNames] = await Promise.all([
    computeDailySnapshot(requestedDate),
    DailyCloseout.find({ date: { $in: weekDateKeys } }).lean(),
    buildCategoryNameMap(),
  ])

  const closeoutByDate = new Map(closeouts.map((c) => [c.date, c]))
  const currentCloseout = closeoutByDate.get(requestedDate) || null

  const weekStrip = weekDateKeys.map((dk) => {
    const doc = closeoutByDate.get(dk)
    return {
      date: dk,
      count: snapshot.countByDate.get(dk) || 0,
      isClosed: doc?.status === 'closed',
    }
  })

  const incomeEntries = snapshot.dayIncomes.map((inc) => ({
    id: String(inc._id),
    date: toDateKeyIST(inc.transactionDate),
    description: inc.description,
    category: categoryNames.get(String(inc.category)) || 'Category',
    paymentMethod: PAYMENT_LABELS[inc.paymentMethod] || inc.paymentMethod,
    amount: roundMoney(inc.amount),
    entryType: 'income',
  }))

  const expenseEntries = [
    ...snapshot.dayExpenses.map((exp) => ({
      id: String(exp._id),
      date: toDateKeyIST(exp.transactionDate),
      description: exp.description,
      category: categoryNames.get(String(exp.category)) || 'Category',
      paymentMethod: PAYMENT_LABELS[exp.paymentMethod] || exp.paymentMethod,
      amount: roundMoney(exp.amount),
      entryType: 'expense',
    })),
    ...snapshot.dayRefunds.map((ref) => ({
      id: String(ref._id),
      date: toDateKeyIST(ref.transactionDate),
      description: `${ref.customer} — ${ref.refundReason}`,
      category: 'Refund paid',
      paymentMethod: PAYMENT_LABELS[ref.paymentMethod] || ref.paymentMethod,
      amount: roundMoney(ref.refundAmount),
      entryType: 'refund',
    })),
  ]

  response.json({
    date: requestedDate,
    summary: snapshot.summary,
    isClosed: currentCloseout?.status === 'closed',
    closeout: formatCloseout(currentCloseout),
    weekStrip,
    incomeEntries,
    expenseEntries,
  })
}

export async function closeDay(request, response) {
  if (!ensureConnected(response)) return

  const dateKey =
    typeof request.body?.date === 'string' ? request.body.date.trim() : ''
  const note =
    typeof request.body?.note === 'string' ? request.body.note.trim() : ''

  if (!isValidDateKey(dateKey)) {
    response.status(400).json({ message: 'Provide a valid date in YYYY-MM-DD format.' })
    return
  }
  if (note.length > 500) {
    response.status(400).json({ message: 'Closing note must be 500 characters or fewer.' })
    return
  }

  const existing = await DailyCloseout.findOne({ date: dateKey }).lean()
  if (existing?.status === 'closed') {
    response.status(409).json({
      message: `${formatDisplayDate(dateKey)} is already closed.`,
    })
    return
  }

  const { summary } = await computeDailySnapshot(dateKey)
  const actor = request.authUser

  const updated = await DailyCloseout.findOneAndUpdate(
    { date: dateKey },
    {
      $set: {
        status: 'closed',
        openingBalance: summary.openingBalance,
        incomeTotal: summary.incomeTotal,
        expenseTotal: summary.expenseTotal,
        refundTotal: summary.refundTotal,
        difference: summary.difference,
        closingBalance: summary.closingBalance,
        cashClosingBalance: summary.cashClosingBalance,
        bankClosingBalance: summary.bankClosingBalance,
        entryCount: summary.entryCount,
        note,
        closedBy: actor?._id || null,
        closedByName: actor?.name || actor?.email || 'Admin',
        closedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  ).lean()

  const formatted = formatCloseout(updated)

  await recordActivity({
    request,
    action: 'Closed',
    resource: 'Balance sheet',
    record: `Closed day ${formatDisplayDate(dateKey)}`,
    recordId: String(updated._id),
    before: existing ? formatCloseout(existing) : null,
    after: formatted,
  })

  response.json({ closeout: formatted })
}

export async function reopenDay(request, response) {
  if (!ensureConnected(response)) return

  const dateKey =
    typeof request.body?.date === 'string' ? request.body.date.trim() : ''
  const reason =
    typeof request.body?.reason === 'string' ? request.body.reason.trim() : ''

  if (!isValidDateKey(dateKey)) {
    response.status(400).json({ message: 'Provide a valid date in YYYY-MM-DD format.' })
    return
  }
  if (reason.length > 500) {
    response.status(400).json({ message: 'Reason must be 500 characters or fewer.' })
    return
  }

  const existing = await DailyCloseout.findOne({ date: dateKey }).lean()
  if (!existing || existing.status !== 'closed') {
    response.status(409).json({
      message: `${formatDisplayDate(dateKey)} is not currently closed.`,
    })
    return
  }

  const actor = request.authUser

  const updated = await DailyCloseout.findOneAndUpdate(
    { date: dateKey },
    {
      $set: {
        status: 'open',
        reopenedBy: actor?._id || null,
        reopenedByName: actor?.name || actor?.email || 'Superadmin',
        reopenedAt: new Date(),
        reopenReason: reason,
      },
    },
    { returnDocument: 'after', runValidators: true }
  ).lean()

  const formatted = formatCloseout(updated)

  await recordActivity({
    request,
    action: 'Reopened',
    resource: 'Balance sheet',
    record: `Reopened day ${formatDisplayDate(dateKey)}`,
    recordId: String(updated._id),
    before: formatCloseout(existing),
    after: formatted,
  })

  response.json({ closeout: formatted })
}
