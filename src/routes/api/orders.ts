import prisma from '~/lib/prisma'

export const GET = async () => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        customer: true,
        impositions: true,
        productions: true
      },
      orderBy: { createdAt: 'desc' }
    })
    return new Response(JSON.stringify(orders), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch orders' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export const POST = async (request: Request) => {
  try {
    const body = await request.json()
    const { customerId, productName, specification, quantity, paperType, paperSize, colorMode, orderDate, deliveryDate, remark } = body

    if (!customerId || !productName || !quantity) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const orderNo = `ORD${Date.now()}`
    const order = await prisma.order.create({
      data: {
        orderNo,
        customerId,
        productName,
        specification,
        quantity: parseInt(quantity),
        paperType,
        paperSize,
        colorMode,
        status: 'pending',
        orderDate: orderDate ? new Date(orderDate) : new Date(),
        deliveryDate: deliveryDate ? new Date(deliveryDate) : undefined,
        remark
      },
      include: { customer: true }
    })
    return new Response(JSON.stringify(order), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to create order' }), {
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
      return new Response(JSON.stringify({ error: 'Missing order ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const body = await request.json()
    const { productName, specification, quantity, paperType, paperSize, colorMode, status, deliveryDate, remark } = body

    const order = await prisma.order.update({
      where: { id },
      data: {
        productName,
        specification,
        quantity: quantity ? parseInt(quantity) : undefined,
        paperType,
        paperSize,
        colorMode,
        status,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : undefined,
        remark,
        updatedAt: new Date()
      },
      include: { customer: true }
    })
    return new Response(JSON.stringify(order), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update order' }), {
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
      return new Response(JSON.stringify({ error: 'Missing order ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    await prisma.$transaction([
      prisma.account.deleteMany({ where: { expense: { orderId: id } } }),
      prisma.expense.deleteMany({ where: { orderId: id } }),
      prisma.production.deleteMany({ where: { orderId: id } }),
      prisma.imposition.deleteMany({ where: { orderId: id } }),
      prisma.order.delete({ where: { id } })
    ])
    
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to delete order' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
