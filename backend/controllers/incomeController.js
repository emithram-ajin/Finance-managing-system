import mongoose from 'mongoose'
import { createFinancialRecordController } from './financialRecordController.js'
import { Income } from '../models/Income.js'

const controller = createFinancialRecordController({
  Model: Income,
  categoryKind: 'income',
  resource: 'Income',
  responseKey: 'incomes',
  bankAccountField: 'receivingBankAccount',
})

export const listIncomes = controller.list
export const getIncome = controller.get
export const createIncome = controller.create
export const updateIncome = controller.update
export const deleteIncome = controller.delete
