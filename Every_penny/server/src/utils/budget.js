import { Budget } from '../models/Budget.js'
import { Transaction } from '../models/Transaction.js'

export async function checkBudgetAlerts(ownerId, date, categoryId) {
  // Extract month and year from the date
  const month = date.getUTCMonth() + 1; // getUTCMonth() returns 0-11, so we add 1
  const year = date.getUTCFullYear();
  
  // Find budget by month and year (both numbers)
  const budget = await Budget.findOne({ owner: ownerId, month, year })
  if (!budget) return { overall: null, category: null }

  const monthStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1))
  const monthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1))

  const agg = await Transaction.aggregate([
    { $match: { user: budget.owner, type: 'Expense', date: { $gte: monthStart, $lt: monthEnd } } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ])
  const totalExpense = agg[0]?.total || 0
  const overallLimit = budget.overallLimit || 0
  const overall = overallLimit > 0 ? { totalExpense, overallLimit, exceeded: totalExpense >= overallLimit } : null

  let category = null
  if (categoryId) {
    const catLimit = budget.perCategory.find((c) => String(c.category) === String(categoryId))?.limit || 0
    if (catLimit > 0) {
      const aggCat = await Transaction.aggregate([
        { $match: { user: budget.owner, type: 'Expense', category: categoryId, date: { $gte: monthStart, $lt: monthEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
      const catExpense = aggCat[0]?.total || 0
      category = { totalExpense: catExpense, categoryLimit: catLimit, exceeded: catExpense >= catLimit }
    }
  }

  return { overall, category }
}