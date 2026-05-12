import prisma from '~/lib/prisma'
import { createServerData$, redirect } from '@solidjs/router'

export const GET = async () => {
  try {
    const expenses = await prisma.expense.findMany({
      include: {
        customer: true,
        order: true,
        accounts: true
      },
      orderBy: { createdAt: 'desc' }
    })
    return new Response(JSON.stringify(expenses), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch expenses' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const POST = async (request: Request) => {
  try {
    const body = await request.json()
    const { type, category, amount, description, customerId, orderId, expenseDate } = body

    if (!type || !category || !amount) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const expenseNo = `EXP${Date.now()}`
    const expense = await prisma.expense.create({
      data: {
        expenseNo,
        type,
        category,
        amount: parseFloat(amount),
        description,
        customerId,
        orderId,
        expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
        status: 'unconfirmed',
        isVerified: false
      },
      include: {
        customer: true,
        order: true
      }
    })
    return new Response(JSON.stringify(expense), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error creating expense:', error)
    return new Response(JSON.stringify({ error: 'Failed to create expense' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const PUT = async (request: Request) => {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get('id')
    
    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing expense ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const body = await request.json()
    const { type, category, amount, description, customerId, orderId, status, isVerified, verifiedBy } = body

    const expense = await prisma.expense.update({
      where: { id },
      data: {
        type,
        category,
        amount: amount ? parseFloat(amount) : undefined,
        description,
        customerId,
        orderId,
        status,
        isVerified,
        verifiedBy,
        verifiedAt: isVerified ? new Date() : undefined,
        updatedAt: new Date()
      },
      include: {
        customer: true,
        order: true
      }
    })
    return new Response(JSON.stringify(expense), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update expense' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const DELETE = async (request: Request) => {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get('id')
    
    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing expense ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    await prisma.account.deleteMany({ where: { expenseId: id } })
    await prisma.expense.delete({ where: { id } })
    
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete expense' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
