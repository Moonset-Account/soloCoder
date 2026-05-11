import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { validatePlateNumber, validateVin, validateYear, validateMileage } from '$lib/utils';

export const GET: RequestHandler = async ({ url, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const status = url.searchParams.get('status');
    const isAbnormal = url.searchParams.get('isAbnormal');
    const search = url.searchParams.get('search');
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '50');

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (isAbnormal !== null) {
      where.isAbnormal = isAbnormal === 'true';
    }

    if (search) {
      where.OR = [
        { plateNumber: { contains: search } },
        { vin: { contains: search } },
        { brand: { contains: search } },
        { model: { contains: search } }
      ];
    }

    const [total, vehicles] = await Promise.all([
      prisma.vehicle.count({ where }),
      prisma.vehicle.findMany({
        where,
        include: {
          createdBy: {
            select: { id: true, name: true, role: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      })
    ]);

    return json({
      success: true,
      data: {
        vehicles,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      }
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    return json({ success: false, error: '获取车辆列表失败' }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      plateNumber,
      vin,
      brand,
      model,
      year,
      mileage,
      color,
      fuelType,
      transmission,
      bodyType,
      firstRegisterDate
    } = body;

    if (!plateNumber || !vin || !brand || !model || !year || mileage === undefined) {
      return json({ success: false, error: '请填写必填字段' }, { status: 400 });
    }

    if (!validatePlateNumber(plateNumber)) {
      return json({ success: false, error: '车牌号格式不正确' }, { status: 400 });
    }

    if (!validateVin(vin)) {
      return json({ success: false, error: 'VIN码格式不正确' }, { status: 400 });
    }

    if (!validateYear(year)) {
      return json({ success: false, error: '年份格式不正确' }, { status: 400 });
    }

    if (!validateMileage(mileage)) {
      return json({ success: false, error: '里程数格式不正确' }, { status: 400 });
    }

    const existingPlate = await prisma.vehicle.findUnique({ where: { plateNumber } });
    if (existingPlate) {
      return json({ success: false, error: '该车牌号已存在' }, { status: 400 });
    }

    const existingVin = await prisma.vehicle.findUnique({ where: { vin } });
    if (existingVin) {
      return json({ success: false, error: '该VIN码已存在' }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        plateNumber,
        vin,
        brand,
        model,
        year: parseInt(year),
        mileage: parseInt(mileage),
        color,
        fuelType: fuelType || 'GASOLINE',
        transmission: transmission || 'AUTOMATIC',
        bodyType,
        firstRegisterDate: firstRegisterDate ? new Date(firstRegisterDate) : null,
        createdById: locals.user.id
      }
    });

    await prisma.auditLog.create({
      data: {
        vehicleId: vehicle.id,
        userId: locals.user.id,
        action: 'CREATE',
        entityType: 'Vehicle',
        entityId: vehicle.id,
        description: `创建车辆档案：${brand} ${model} (${plateNumber})`
      }
    });

    return json({ success: true, data: vehicle });
  } catch (error) {
    console.error('Create vehicle error:', error);
    return json({ success: false, error: '创建车辆失败' }, { status: 500 });
  }
};
