import prisma from '~/lib/prisma'

export const GET = async () => {
  try {
    const accounts = await prisma.account.findMany({
      include: {
        customer: true,
        expense: true
      },
      orderBy: { createdAt: 'desc' }
    })
    return new Response(JSON.stringify(accounts), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch accounts' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const POST = async (request: Request) => {
  try {
    const body = await request.json()
    const { type, amount, paymentMethod, transactionNo, accountDate, customerId, expenseId, operator } = body

    if (!type || !amount) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const accountNo = `ACC${Date.now()}`
    const account = await prisma.account.create({
      data: {
        accountNo,
        type,
        amount: parseFloat(amount),
        paymentMethod,
        transactionNo,
        accountDate: accountDate ? new Date(accountDate) : new Date(),
        customerId,
        expenseId,
        status: 'pending',
        isReconciled: false,
        operator
      },
      include: {
        customer: true,
        expense: true
      }
    })
    return new Response(JSON.stringify(account), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    console.error('Error creating account:', error)
    return new Response(JSON.stringify({ error: 'Failed to create account' }), {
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
      return new Response(JSON.stringify({ error: 'Missing account ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const body = await request.json()
    const { type, amount, paymentMethod, transactionNo, accountDate, customerId, expenseId, status, isReconciled, operator } = body

    const account = await prisma.account.update({
      where: { id },
      data: {
        type,
        amount: amount ? parseFloat(amount) : undefined,
        paymentMethod,
        transactionNo,
        accountDate: accountDate ? new Date(accountDate) : undefined,
        customerId,
        expenseId,
        status,
        isReconciled,
        reconciledAt: isReconciled ? new Date() : undefined,
        operator,
        updatedAt: new Date()
      },
      include: {
        customer: true,
        expense: true
      }
    })
    return new Response(JSON.stringify(account), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update account' }), {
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
      return new Response(JSON.stringify({ error: 'Missing account ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    await prisma.account.delete({ where: { id } })
    
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete account' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
