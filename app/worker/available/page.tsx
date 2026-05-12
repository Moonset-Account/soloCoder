'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/components/providers/AuthProvider';
import { getStatusText, getStatusColor, formatDate, getPriorityText, getPriorityColor } from '@/lib/utils';
import Link from 'next/link';
import { Search, Wrench, CheckCircle } from 'lucide-react';

interface WorkOrder {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  building: { name: string };
  creator: { name: string };
  contactPhone?: string;
}

export default function AvailableOrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [claimingId, setClaimingId] = useState<string | null>(null);

  useEffect(() => {
    fetchOrders();
  }, [token]);

  const fetchOrders = async () => {
    if (!token) return;

    try {
      const url = new URL('/api/work-orders', window.location.origin);
      url.searchParams.append('status', 'PENDING');

      const response = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data.filter((o: WorkOrder) => o.status === 'PENDING'));
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const claimOrder = async (orderId: string) => {
    if (!token) return;

    setClaimingId(orderId);
    try {
      const response = await fetch(`/api/work-orders/${orderId}/claim`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
      }
    } catch (error) {
      console.error('Failed to claim order:', error);
    } finally {
      setClaimingId(null);
    }
  };

  const filteredOrders = orders.filter((order) =>
    order.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">可抢单列表</h1>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索工单..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Wrench className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">暂无可抢的工单</h3>
            <p className="text-gray-500">所有待处理的工单都已被接单</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="font-medium text-gray-900 truncate">{order.title}</h3>
                      <span className={`badge ${getStatusColor(order.status)} flex-shrink-0`}>
                        {getStatusText(order.status)}
                      </span>
                      <span className={`badge ${getPriorityColor(order.priority)} flex-shrink-0`}>
                        {getPriorityText(order.priority)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                      {order.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                      <span>{order.building.name}</span>
                      <span>{order.creator.name}</span>
                      <span>{formatDate(order.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => claimOrder(order.id)}
                      disabled={claimingId === order.id}
                      className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
                    >
                      {claimingId === order.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white inline-block mr-2"></div>
                      ) : (
                        <CheckCircle className="h-4 w-4 inline-block mr-2" />
                      )}
                      抢单
                    </button>
                    <Link
                      href={`/orders/${order.id}`}
                      className="btn-secondary px-4 py-2 text-sm text-center"
                    >
                      查看详情
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
