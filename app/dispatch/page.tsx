'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { getStatusText, getStatusColor, formatDate } from '@/lib/utils';
import { GripVertical, User, Building2 } from 'lucide-react';

interface WorkOrder {
  id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
  creator: { name: string };
  assignee?: { name: string };
  building: { name: string };
}

const statusColumns = ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'PARTS_REQUESTED', 'COMPLETED'];

function SortableItem({ order }: { order: WorkOrder }) {
  return (
    <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200 cursor-move hover:shadow-md transition-shadow">
      <div className="flex items-start gap-2">
        <GripVertical className="h-4 w-4 text-gray-400 flex-shrink-0 mt-1" />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 truncate">{order.title}</h4>
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Building2 className="h-3 w-3" />
              <span>{order.building.name}</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <User className="h-3 w-3" />
              <span>{order.creator.name}</span>
            </div>
            {order.assignee && (
              <div className="flex items-center gap-1 text-xs text-green-600">
                <User className="h-3 w-3" />
                <span>{order.assignee.name}</span>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-2">{formatDate(order.createdAt)}</p>
        </div>
      </div>
    </div>
  );
}

export default function DispatchPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Record<string, WorkOrder[]>>({});
  const [isLoading, setIsLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchOrders();
  }, [token]);

  const fetchOrders = async () => {
    if (!token) return;

    try {
      const response = await fetch('/api/work-orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data: WorkOrder[] = await response.json();
        const grouped: Record<string, WorkOrder[]> = {};
        statusColumns.forEach((status) => {
          grouped[status] = data.filter((o) => o.status === status);
        });
        setOrders(grouped);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    let sourceColumn: string | null = null;
    let targetColumn: string | null = null;
    let sourceIndex: number | null = null;
    let targetIndex: number | null = null;

    for (const column of statusColumns) {
      const idx = orders[column]?.findIndex((o) => o.id === activeId);
      if (idx !== -1 && idx !== undefined) {
        sourceColumn = column;
        sourceIndex = idx;
      }
      const overIdx = orders[column]?.findIndex((o) => o.id === overId);
      if (overIdx !== -1 && overIdx !== undefined) {
        targetColumn = column;
        targetIndex = overIdx;
      }
      if (statusColumns.includes(overId)) {
        targetColumn = overId;
        targetIndex = orders[overId]?.length || 0;
      }
    }

    if (!sourceColumn || !targetColumn) return;

    if (sourceColumn === targetColumn && sourceIndex !== null && targetIndex !== null) {
      setOrders((prev) => ({
        ...prev,
        [sourceColumn]: arrayMove(prev[sourceColumn], sourceIndex, targetIndex),
      }));
    } else {
      const order = orders[sourceColumn]?.[sourceIndex!];
      if (order) {
        setOrders((prev) => ({
          ...prev,
          [sourceColumn]: prev[sourceColumn].filter((_, i) => i !== sourceIndex),
          [targetColumn]: [...(prev[targetColumn] || []), { ...order, status: targetColumn }],
        }));

        await fetch(`/api/work-orders/${order.id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: targetColumn }),
        });
      }
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">调度中心</h1>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {statusColumns.map((status) => (
              <div key={status} className="bg-gray-100 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-900">{getStatusText(status)}</h2>
                  <span className={`badge ${getStatusColor(status)}`}>
                    {orders[status]?.length || 0}
                  </span>
                </div>

                <SortableContext
                  items={orders[status]?.map((o) => o.id) || []}
                  strategy={verticalListSortingStrategy}
                  id={status}
                >
                  <div className="space-y-3 min-h-32">
                    {orders[status]?.map((order) => (
                      <SortableItem key={order.id} order={order} />
                    ))}
                    {(!orders[status] || orders[status].length === 0) && (
                      <div className="text-center py-8 text-gray-400 text-sm">
                        暂无工单
                      </div>
                    )}
                  </div>
                </SortableContext>
              </div>
            ))}
          </div>
        </DndContext>
      </div>
    </DashboardLayout>
  );
}
