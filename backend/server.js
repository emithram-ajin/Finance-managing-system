import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { connectDB } from './config/db.js'
import activityLogsRouter from './routes/activityLogs.js'
import authRouter from './routes/auth.js'
import balanceSheetRouter from './routes/balanceSheet.js'
import bankAccountsRouter from './routes/bankAccounts.js'
import bdosRouter from './routes/bdos.js'
import categoriesRouter from './routes/categories.js'
import companySettingsRouter from './routes/companySettings.js'
import expensesRouter from './routes/expenses.js'
import expenseRefundsRouter from './routes/expenseRefunds.js'
import incomesRouter from './routes/incomes.js'
import invoicesRouter from './routes/invoices.js'
import customersRouter from './routes/customers.js'
import notesRouter from './routes/notes.js'
import payrollRouter from './routes/payroll.js'
import productsRouter from './routes/products.js'
import quotationsRouter from './routes/quotations.js'
import servicesRouter from './routes/services.js'
import staffRouter from './routes/staff.js'

const app = express()
const port = Number(process.env.PORT) || 5010

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '10kb' }))
app.use('/api/auth', authRouter)
app.use('/api/staff', staffRouter)
app.use('/api/activity-logs', activityLogsRouter)
app.use('/api/company-settings', companySettingsRouter)
app.use('/api/bank-accounts', bankAccountsRouter)
app.use('/api/balance-sheet', balanceSheetRouter)
app.use('/api/bdos', bdosRouter)
app.use('/api/categories', categoriesRouter)
app.use('/api/expenses', expensesRouter)
app.use('/api/expense-refunds', expenseRefundsRouter)
app.use('/api/incomes', incomesRouter)
app.use('/api/invoices', invoicesRouter)
app.use('/api/customers', customersRouter)
app.use('/api/notes', notesRouter)
app.use('/api/payroll', payrollRouter)
app.use('/api/products', productsRouter)
app.use('/api/quotations', quotationsRouter)
app.use('/api/services', servicesRouter)

app.use((error, request, response, next) => {
  console.error('API request failed:', error)
  response.status(error.status || 500).json({
    message: error.status && error.status < 500 ? 'Invalid request.' : 'An unexpected server error occurred.',
  })
})

async function startServer() {
  if (process.env.MONGODB_URI) {
    await connectDB(process.env.MONGODB_URI)
  } else {
    console.info('MONGODB_URI is not set; starting without a database connection.')
  }

  app.listen(port, () => {
    console.info(`Finance API listening on port ${port}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start the Finance API:', error)
  process.exitCode = 1
})