import { RecurringTemplate } from '../models/RecurringTemplate.js'
import { Transaction } from '../models/Transaction.js'

function addNext(unit, interval, d) {
  const nd = new Date(d)
  const count = interval && interval > 0 ? interval : 1

  if (unit === 'day' || unit === 'daily') nd.setDate(nd.getDate() + count)
  else if (unit === 'week' || unit === 'weekly') nd.setDate(nd.getDate() + (count * 7))
  else if (unit === 'month' || unit === 'monthly') nd.setMonth(nd.getMonth() + count)
  else if (unit === 'year' || unit === 'yearly') nd.setFullYear(nd.getFullYear() + count)

  return nd
}

export async function runOnce() {
  const now = new Date()
  // Find templates that are due or new
  const templates = await RecurringTemplate.find({
    isActive: true,
    $or: [{ nextOccurrence: { $lte: now } }, { nextOccurrence: { $exists: false } }]
  })

  for (const t of templates) {
    let next = t.nextOccurrence ? new Date(t.nextOccurrence) : new Date(t.startDate)
    let modified = false

    // Safety: prevent infinite loops (e.g. max 100 iterations per run)
    let safetyCounter = 0
    const MAX_ITERATIONS = 50

    while (next <= now && safetyCounter < MAX_ITERATIONS) {
      // Check End Date
      if (t.endDate && next > t.endDate) {
        t.isActive = false
        t.nextOccurrence = null
        modified = true
        break
      }

      // Check End After Times (if implemented, requires tracking count. Skipping complex count logic for now to ensure date-safety first)
      // Ideally we'd decrement endAfterTimes or increment a runCount. 
      // For now, focusing on the date catch-up requested.

      // Create transaction
      await Transaction.create({
        user: t.owner,
        amount: t.amount,
        date: next,
        type: t.type || 'Expense', // schema defaults to Expense? 
        category: t.category, // Assuming this field exists and is ObjectId
        paymentMethod: t.paymentMethod, // if exists
        note: t.name || t.note || 'Recurring Expense'
      })

      // Calculate next
      next = addNext(t.frequencyUnit || t.frequency, t.frequencyValue || 1, next)

      t.nextOccurrence = next
      modified = true
      safetyCounter++
    }

    if (modified) {
      // If we stopped because of endDate, isActive might be false
      if (t.endDate && next > t.endDate) {
        t.isActive = false
        t.nextOccurrence = null // clear it
      }

      await RecurringTemplate.updateOne({ _id: t._id }, {
        nextOccurrence: t.nextOccurrence,
        isActive: t.isActive
      })
    }
  }
}

export function startRecurringWorker() {
  const interval = Number(process.env.RECURRING_WORKER_INTERVAL_MS || 60000)
  setInterval(() => {
    runOnce().catch(() => { })
  }, interval)
}