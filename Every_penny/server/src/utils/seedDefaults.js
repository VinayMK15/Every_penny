import { Category } from '../models/Category.js'
import { PaymentMethod } from '../models/PaymentMethod.js'

export async function ensureDefaults() {
  const defaultCategories = [
    { name: 'Salary', type: 'Income' },
    { name: 'Freelance', type: 'Income' },
    { name: 'Business', type: 'Income' },
    { name: 'Passive Income', type: 'Income' },
    { name: 'Food', type: 'Expense' },
    { name: 'Dining Out', type: 'Expense' },
    { name: 'Groceries', type: 'Expense' },
    { name: 'Transport', type: 'Expense' },
    { name: 'Housing', type: 'Expense' },
    { name: 'Rent', type: 'Expense' },
    { name: 'Utilities', type: 'Expense' },
    { name: 'Bills', type: 'Expense' },
    { name: 'Shopping', type: 'Expense' },
    { name: 'Health', type: 'Expense' },
    { name: 'Education', type: 'Expense' },
    { name: 'Entertainment', type: 'Expense' },
    { name: 'Subscriptions', type: 'Expense' },
    { name: 'Personal Care', type: 'Expense' },
    { name: 'Travel', type: 'Expense' },
    { name: 'Gifts', type: 'Expense' },
    { name: 'Investment', type: 'Expense' }
  ]
  for (const c of defaultCategories) {
    await Category.updateOne({ name: c.name, isDefault: true }, { $setOnInsert: { ...c, isDefault: true } }, { upsert: true })
  }

  const defaultPMs = ['Cash', 'Bank', 'Credit Card']
  for (const name of defaultPMs) {
    await PaymentMethod.updateOne({ name, isDefault: true }, { $setOnInsert: { name, isDefault: true } }, { upsert: true })
  }
}