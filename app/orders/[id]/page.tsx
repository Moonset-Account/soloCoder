'use client';

import { useEffect, useState, useRef } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/components/providers/AuthProvider';
import { getStatusText, getStatusColor, formatDateTime, getPriorityText, getPriorityColor } from '@/lib/utils';
import { Clock, User, MapPin, MessageSquare, CheckCircle, AlertCircle, Camera, PenTool } from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';

interface TimelineEntry {
  id: string;
  status: string;
  description: string;
  createdAt: string;
  user: { name: string };
  signatureUrl?: string;
}

interface Photo {
  id: string;
  url: string;
  fileName: string;
}

interface WorkOrder {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  createdAt: string;
  contactPhone?: string;
  locationNote?: string;
  creator: { name: string };
  assignee?: { name: string };
  building: { name: string };
  location?: { name: string; roomNumber?: string };
  photos: Photo[];
  timeline: TimelineEntry[];
}

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const { token, user } = useAuth();
  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [showSignature, setShowSignature] = useState(false);
  const [rating, setRating] = useState(5);
  const [evaluation, setEvaluation] = useState('');
  const sigCanvasRef = useRef<SignatureCanvas>(null);

  useEffect(() => {
    fetchWorkOrder();
  }, [params.id, token]);

  const fetchWorkOrder = async () => {
    if (!token) return;

    try {
      const response = await fetch(`/api/work-orders/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setWorkOrder(data);
      }
    } catch (error) {
      console.error('Failed to fetch work order:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStatus = async (status: string) => {
    if (!token || !workOrder) return;

    try {
      const response = await fetch(`/api/work-orders/${params.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        fetchWorkOrder();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const claimOrder = async () => {
    if (!token) return;

    try {
      const response = await fetch(`/api/work-orders/${params.id}/claim`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        fetchWorkOrder();
      }
    } catch (error) {
      console.error('Failed to claim order:', error);
    }
  };

  const submitComment = async () => {
    if (!token || !comment.trim()) return;

    try {
      const response = await fetch(`/api/work-orders/${params.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: comment }),
      });

      if (response.ok) {
        setComment('');
        fetchWorkOrder();
      }
    } catch (error) {
      console.error('Failed to submit comment:', error);
    }
  };

  const submitEvaluation = async () => {
    if (!token) return;

    try {
      const signatureData = sigCanvasRef.current?.toDataURL();
      const response = await fetch(`/api/work-orders/${params.id}/evaluate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating,
          comment: evaluation,
          signature: signatureData,
        }),
      });

      if (response.ok) {
        setShowSignature(false);
        fetchWorkOrder();
      }
    } catch (error) {
      console.error('Failed to submit evaluation:', error);
    }
  };

  const requestRework = async () => {
    if (!token || !evaluation.trim()) return;

    try {
      const response = await fetch(`/api/work-orders/${params.id}/rework`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: evaluation }),
      });

      if (response.ok) {
        setShowSignature(false);
        setEvaluation('');
        fetchWorkOrder();
      }
    } catch (error) {
      console.error('Failed to request rework:', error);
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

  if (!workOrder) {
    return (
      <DashboardLayout>
        <div className="p-4 sm:p-6 lg:p-8 text-center py-12">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">工单不存在</p>
        </div>
      </DashboardLayout>
    );
  }

  const canClaim = user?.role === 'MAINTENANCE_WORKER' && workOrder.status === 'PENDING' && !workOrder.assignee;
  const canStart = user?.role === 'MAINTENANCE_WORKER' && workOrder.status === 'ASSIGNED' && workOrder.assignee?.id === user.id;
  const canComplete = user?.role === 'MAINTENANCE_WORKER' && workOrder.status === 'IN_PROGRESS' && workOrder.assignee?.id === user.id;
  const canEvaluate = user?.role === 'STUDENT' && workOrder.status === 'COMPLETED';

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{workOrder.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <span className={`badge ${getStatusColor(workOrder.status)}`}>
              {getStatusText(workOrder.status)}
            </span>
            <span className={`badge ${getPriorityColor(workOrder.priority)}`}>
              {getPriorityText(workOrder.priority)}
            </span>
            <span className="text-sm text-gray-500">
              工单编号: {workOrder.id.slice(0, 8)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">问题描述</h2>
              <p className="text-gray-700 whitespace-pre-wrap">{workOrder.description}</p>

              {workOrder.photos.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <Camera className="h-4 w-4 mr-1" />
                    照片凭证
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {workOrder.photos.map((photo) => (
                      <div key={photo.id} className="aspect-square rounded-lg overflow-hidden">
                        <img
                          src={photo.url}
                          alt={photo.fileName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">处理时间线</h2>
              <div className="space-y-4">
                {workOrder.timeline.map((entry, index) => (
                  <div key={entry.id} className="relative pl-8">
                    {index < workOrder.timeline.length - 1 && (
                      <div className="absolute left-3 top-3 bottom-0 w-0.5 bg-gray-200"></div>
                    )}
                    <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center">
                      <CheckCircle className="h-4 w-4 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{entry.description}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {entry.user.name} · {formatDateTime(entry.createdAt)}
                      </p>
                      {entry.signatureUrl && (
                        <div className="mt-2 p-2 bg-gray-50 rounded-lg inline-block">
                          <p className="text-xs text-gray-500 mb-1">电子签名</p>
                          <img src={entry.signatureUrl} alt="签名" className="h-12" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">沟通记录</h2>
              <div className="space-y-4">
                {workOrder.timeline
                  .filter((t) => t.description.includes('评论'))
                  .map((entry) => (
                    <div key={entry.id} className="flex gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium">
                        {entry.user.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{entry.user.name}</span>
                          <span className="text-xs text-gray-500">{formatDateTime(entry.createdAt)}</span>
                        </div>
                        <p className="text-sm text-gray-700 mt-1">{entry.description.replace('评论: ', '')}</p>
                      </div>
                    </div>
                  ))}
              </div>
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="输入评论..."
                  className="flex-1 input-field"
                  onKeyPress={(e) => e.key === 'Enter' && submitComment()}
                />
                <button
                  onClick={submitComment}
                  className="btn-primary px-4"
                >
                  <MessageSquare className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">位置信息</h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{workOrder.building.name}</p>
                    {workOrder.location && (
                      <p className="text-sm text-gray-600">
                        {workOrder.location.name} {workOrder.location.roomNumber || ''}
                      </p>
                    )}
                    {workOrder.locationNote && (
                      <p className="text-sm text-gray-500 mt-1">{workOrder.locationNote}</p>
                    )}
                  </div>
                </div>
                {workOrder.contactPhone && (
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{workOrder.contactPhone}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">相关人员</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-medium">
                    {workOrder.creator.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{workOrder.creator.name}</p>
                    <p className="text-xs text-gray-500">报修人</p>
                  </div>
                </div>
                {workOrder.assignee && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-medium">
                      {workOrder.assignee.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{workOrder.assignee.name}</p>
                      <p className="text-xs text-gray-500">维修师傅</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">操作</h2>
              <div className="space-y-3">
                {canClaim && (
                  <button onClick={claimOrder} className="w-full btn-primary">
                    接单
                  </button>
                )}
                {canStart && (
                  <button
                    onClick={() => updateStatus('IN_PROGRESS')}
                    className="w-full btn-primary"
                  >
                    开始维修
                  </button>
                )}
                {canComplete && (
                  <button
                    onClick={() => updateStatus('COMPLETED')}
                    className="w-full btn-primary"
                  >
                    完成维修
                  </button>
                )}
                {canEvaluate && !showSignature && (
                  <button
                    onClick={() => setShowSignature(true)}
                    className="w-full btn-primary"
                  >
                    验收评价
                  </button>
                )}
              </div>
            </div>

            {showSignature && (
              <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">验收评价</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      评分
                    </label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`text-2xl ${
                            star <= rating ? 'text-yellow-500' : 'text-gray-300'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      评价
                    </label>
                    <textarea
                      rows={3}
                      value={evaluation}
                      onChange={(e) => setEvaluation(e.target.value)}
                      className="input-field resize-none"
                      placeholder="请输入您的评价或返修说明..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      电子签名
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-2">
                      <SignatureCanvas
                        ref={sigCanvasRef}
                        penColor="black"
                        canvasProps={{
                          className: 'signature-canvas w-full h-32',
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => sigCanvasRef.current?.clear()}
                      className="text-sm text-primary-600 mt-1"
                    >
                      清除签名
                    </button>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={requestRework}
                      className="flex-1 btn-secondary"
                    >
                      申请返修
                    </button>
                    <button
                      onClick={submitEvaluation}
                      className="flex-1 btn-primary"
                    >
                      确认验收
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
