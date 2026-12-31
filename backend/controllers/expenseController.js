import { createFinancialRecordController } from './financialRecordController.js'
import { Expense } from '../models/Expense.js'

const controller = createFinancialRecordController({
  Model: Expense,
  categoryKind: 'expenses',
  resource: 'Expense',
  responseKey: 'expenses',
  bankAccountField: 'payingBankAccount',
})

export const listExpenses = controller.list
export const getExpense = controller.get
export const createExpense = controller.create
export const updateExpense = controller.update
export const deleteExpense = controller.delete
