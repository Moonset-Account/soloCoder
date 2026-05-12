'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/components/providers/AuthProvider';
import { Search, Package, Check, X } from 'lucide-react';

interface PartRequest {
  id: string;
  quantity: number;
  status: string;
  note?: string;
  createdAt: string;
  part: { name: string; sku: string };
  requestedBy: { name: string };
}

export default class PartRequestsPage extends React.Component {
  static useAuth = useAuth;
  
  render() {
    return <PartRequestsPageContent />;
  }
}

function PartRequestsPageContent() {
  const { token } = useAuth();
  const [requests, setRequests] = useState<PartRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, [token]);

  const fetchRequests = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const response = await fetch('/api/part-requests', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setRequests(data);
      }
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const approveRequest = async (requestId: string) => {
    try {
      const response = await fetch(`/api/part-requests/${requestId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        fetchRequests();
      }
    } catch (error) {
      console.error('Failed to approve request:', error);
    }
  };

  const rejectRequest = async (requestId: string) => {
    try {
      const response = await fetch(`/api/part-requests/${requestId}/reject`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        fetchRequests();
      }
    } catch (error) {
      console.error('Failed to reject request:', error);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">领用申请</h1>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">暂无领用申请</h3>
            <p className="text-gray-500">所有申请已处理完毕</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      备件
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      数量
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      申请人
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      申请时间
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      备注
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      状态
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{req.part.name}</p>
                          <p className="text-xs text-gray-500 font-mono">{req.part.sku}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{req.quantity}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{req.requestedBy.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {new Date(req.createdAt).toLocaleDateString('zh-CN')}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">{req.note || '-'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            req.status === 'PENDING'
                              ? 'bg-yellow-100 text-yellow-800'
                              : req.status === 'APPROVED'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {req.status === 'PENDING'
                            ? '待审批'
                            : req.status === 'APPROVED'
                            ? '已通过'
                            : '已拒绝'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {req.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => approveRequest(req.id)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="通过"
                            >
                              <Check className="h-5 w-5" />
                            </button>
                            <button
                              onClick={() => rejectRequest(req.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="拒绝"
                            >
                              <X className="h-5 w-5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
