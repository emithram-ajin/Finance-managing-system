import 'dotenv/config'
import mongoose from 'mongoose'
import { hashPassword } from '../lib/auth.js'
import { User } from '../models/User.js'
import { connectDB } from '../config/db.js'

async function seedSuperadmin() {
  const { MONGODB_URI, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD, SUPERADMIN_NAME } = process.env
  const email = SUPERADMIN_EMAIL?.trim().toLowerCase()
  if (!MONGODB_URI) throw new Error('MONGODB_URI must be set before seeding the superadmin.')
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set SUPERADMIN_EMAIL to a valid email address.')
  }
  if (!SUPERADMIN_PASSWORD || SUPERADMIN_PASSWORD.length < 12 || SUPERADMIN_PASSWORD.length > 128) {
    throw new Error('SUPERADMIN_PASSWORD must be between 12 and 128 characters.')
  }

  await connectDB(MONGODB_URI)
  await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name: SUPERADMIN_NAME?.trim() || 'Superadmin',
        passwordHash: await hashPassword(SUPERADMIN_PASSWORD),
        role: 'superadmin',
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
  )
  console.info('Superadmin account seeded.')
}

seedSuperadmin()
  .catch((error) => {
    console.error('Failed to seed superadmin:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
