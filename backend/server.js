import 'dotenv/config'
import express from 'express'
import { connectDB } from './config/db.js'

const app = express()
const port = 5010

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