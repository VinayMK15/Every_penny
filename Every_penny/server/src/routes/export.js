import express from 'express'
import { authRequired } from '../middleware/auth.js'
import { Transaction } from '../models/Transaction.js'

const router = express.Router()

// Export transactions to Excel
router.get('/transactions', authRequired, async (req, res, next) => {
  try {
    const { category, type, startDate, endDate } = req.query
    const q = { user: req.user.id }
    if (category) q.category = category
    if (type) q.type = type
    if (startDate || endDate) {
      q.date = {}
      if (startDate) q.date.$gte = new Date(startDate)
      if (endDate) q.date.$lte = new Date(endDate)
    }

    const transactions = await Transaction.find(q).sort({ date: -1 }).populate('category').populate('paymentMethod')
    
    // Set headers for Excel download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.xlsx')
    
    // Create workbook and worksheet
    const { Workbook } = await import('exceljs')
    const workbook = new Workbook()
    const worksheet = workbook.addWorksheet('Transactions')
    
    // Define columns
    worksheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Name', key: 'note', width: 30 },
      { header: 'Type', key: 'type', width: 10 },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Payment Method', key: 'paymentMethod', width: 20 },
      { header: 'Amount', key: 'amount', width: 15 }
    ]
    
    // Add data
    transactions.forEach(tx => {
      worksheet.addRow({
        date: tx.date.toISOString().split('T')[0],
        note: tx.note,
        type: tx.type,
        category: tx.category ? tx.category.name : 'None',
        paymentMethod: tx.paymentMethod ? tx.paymentMethod.name : 'None',
        amount: tx.amount
      })
    })
    
    // Write to response
    await workbook.xlsx.write(res)
    res.end()
  } catch (e) {
    next(e)
  }
})

export default router