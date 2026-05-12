import prisma from '~/lib/prisma'

export const GET = async (request: Request) => {
  try {
    const url = new URL(request.url)
    const startDate = url.searchParams.get('startDate')
    const endDate = url.searchParams.get('endDate')

    const dateFilter = startDate && endDate ? {
      accountDate: {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    } : {}

    const expenseDateFilter = startDate && endDate ? {
      expenseDate: {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    } : {}

    const accounts = await prisma.account.findMany({
      where: dateFilter,
      include: { customer: true }
    })

    const expenses = await prisma.expense.findMany({
      where: expenseDateFilter,
      include: { customer: true }
    })

    const orders = await prisma.order.findMany({
      include: { impositions: true, productions: true }
    })

    const productions = await prisma.production.findMany()

    const totalIncome = accounts
      .filter(a => a.type === 'income')
      .reduce((sum, a) => sum + a.amount, 0)

    const totalExpense = accounts
      .filter(a => a.type === 'expense')
      .reduce((sum, a) => sum + a.amount, 0)

    const pendingIncome = accounts
      .filter(a => a.type === 'income' && a.status === 'pending')
      .reduce((sum, a) => sum + a.amount, 0)

    const pendingExpense = accounts
      .filter(a => a.type === 'expense' && a.status === 'pending')
      .reduce((sum, a) => sum + a.amount, 0)

    const totalInput = productions.reduce((sum, p) => sum + p.inputQuantity, 0)
    const totalOutput = productions.reduce((sum, p) => sum + p.outputQuantity, 0)
    const totalWaste = productions.reduce((sum, p) => sum + p.wasteQuantity, 0)
    const averageYield = totalInput > 0 ? totalOutput / totalInput : 0

    const customerStats = await prisma.customer.findMany({
      include: {
        orders: true,
        expenses: true
      }
    })

    const orderStats = {
      total: orders.length,
      pending: orders.filter(o => o.status === 'pending').length,
      inProgress: orders.filter(o => o.status === 'in_progress').length,
      completed: orders.filter(o => o.status === 'completed').length
    }

    const expenseStats = {
      total: expenses.length,
      unconfirmed: expenses.filter(e => e.status === 'unconfirmed').length,
      confirmed: expenses.filter(e => e.status === 'confirmed').length,
      verified: expenses.filter(e => e.isVerified).length
    }

    const categoryBreakdown = expenses.reduce((acc, e) => {
      if (!acc[e.category]) {
        acc[e.category] = { income: 0, expense: 0 }
      }
      if (e.type === 'income') {
        acc[e.category].income += e.amount
      } else {
        acc[e.category].expense += e.amount
      }
      return acc
    }, {} as Record<string, { income: number; expense: number }>)

    const anomalies = []

    const lowYieldProductions = productions.filter(p => p.yieldRate < 0.9)
    if (lowYieldProductions.length > 0) {
      anomalies.push({
        type: 'low_yield',
        message: `${lowYieldProductions.length} 个生产任务成品率低于 90%`,
        count: lowYieldProductions.length,
        items: lowYieldProductions
      })
    }

    const unconfirmedExpenses = expenses.filter(e => e.status === 'unconfirmed')
    if (unconfirmedExpenses.length > 0) {
      anomalies.push({
        type: 'unconfirmed_expenses',
        message: `${unconfirmedExpenses.length} 笔费用待确认`,
        count: unconfirmedExpenses.length,
        items: unconfirmedExpenses
      })
    }

    const unreconciledAccounts = accounts.filter(a => !a.isReconciled)
    if (unreconciledAccounts.length > 0) {
      anomalies.push({
        type: 'unreconciled_accounts',
        message: `${unreconciledAccounts.length} 笔账务待核销`,
        count: unreconciledAccounts.length,
        items: unreconciledAccounts
      })
    }

    const statistics = {
      financial: {
        totalIncome,
        totalExpense,
        profit: totalIncome - totalExpense,
        pendingIncome,
        pendingExpense
      },
      production: {
        totalInput,
        totalOutput,
        totalWaste,
        averageYield: Number(averageYield.toFixed(4))
      },
      orders: orderStats,
      expenses: expenseStats,
      categoryBreakdown,
      customerStats,
      anomalies
    }

    return new Response(JSON.stringify(statistics), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error fetching statistics:', error)
    return new Response(JSON.stringify({ error: 'Failed to fetch statistics' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
