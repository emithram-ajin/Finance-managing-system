import mongoose from 'mongoose'

export const STAFF_ROLES = [
  'Viewer',
  'Billing staff',
  'Accounts manager',
  'Operations',
  'Admin',
]

export const STAFF_PERMISSION_KEYS = [
  'onboardStaff',
  'generateInvoices',
  'editProformaNotes',
  'voidProformaInvoices',
  'recordIncomeExpenses',
  'recordCustomerPayments',
  'manageCustomersCatalog',
  'recordViewPayroll',
]

const permissionSchema = new mongoose.Schema(
  Object.fromEntries(STAFF_PERMISSION_KEYS.map((key) => [key, { type: Boolean, default: false }])),
  { _id: false }
)

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    employeeCode: {
      type: String,
      trim: true,
      uppercase: true,
      required() {
        return this.role !== 'superadmin'
      },
      unique: true,
      sparse: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['superadmin', ...STAFF_ROLES], required: true },
    active: { type: Boolean, default: true },
    createSignupCode: { type: Boolean, default: false },
    permissions: { type: permissionSchema, default: () => ({}) },
  },
  { timestamps: true }
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)
