import prisma from '~/lib/prisma'

export const GET = async () => {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        orders: true,
        expenses: true
      },
      orderBy: { createdAt: 'desc' }
    })
    return new Response(JSON.stringify(customers), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch customers' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const POST = async (request: Request) => {
  try {
    const body = await request.json()
    const { name, contact, phone, email, address } = body

    if (!name) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const customer = await prisma.customer.create({
      data: { name, contact, phone, email, address }
    })
    return new Response(JSON.stringify(customer), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to create customer' }), {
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
      return new Response(JSON.stringify({ error: 'Missing customer ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const body = await request.json()
    const { name, contact, phone, email, address } = body

    const customer = await prisma.customer.update({
      where: { id },
      data: { name, contact, phone, email, address, updatedAt: new Date() }
    })
    return new Response(JSON.stringify(customer), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update customer' }), {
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
      return new Response(JSON.stringify({ error: 'Missing customer ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    await prisma.$transaction([
      prisma.account.deleteMany({ where: { customerId: id } }),
      prisma.expense.deleteMany({ where: { customerId: id } }),
      prisma.production.deleteMany({ where: { order: { customerId: id } } }),
      prisma.imposition.deleteMany({ where: { order: { customerId: id } } }),
      prisma.order.deleteMany({ where: { customerId: id } }),
      prisma.customer.delete({ where: { id } })
    ])
    
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete customer' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
