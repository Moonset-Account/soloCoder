import { component$, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import { useNavigate } from '@builder.io/qwik-city';
import { useVerificationsLoader, useRefundAction } from '~/routes/api/verifications/index.get';
import type { User, VerificationWithDetails } from '~/lib/types';

export default component$(() => {
  const verificationsData = useVerificationsLoader();
  const refundAction = useRefundAction();
  const nav = useNavigate();

  const state = useStore<{
    currentUser: User | null;
    selectedVerification: VerificationWithDetails | null;
    showDetailModal: boolean;
    showRefundModal: boolean;
    refundNotes: string;
    filterStatus: string;
    searchText: string;
  }>({
    currentUser: null,
    selectedVerification: null,
    showDetailModal: false,
    showRefundModal: false,
    refundNotes: '',
    filterStatus: 'all',
    searchText: '',
  });

  useVisibleTask$(() => {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      nav('/login');
    } else {
      state.currentUser = JSON.parse(userStr);
    }
  });

  const isAdmin = state.currentUser?.role === 'admin';

  const filteredVerifications = verificationsData.value.verifications.filter((v) => {
    const matchesStatus = state.filterStatus === 'all' || v.status === state.filterStatus;
    const matchesSearch = !state.searchText || 
      v.license_plate.toLowerCase().includes(state.searchText.toLowerCase()) ||
      v.member_name.toLowerCase().includes(state.searchText.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: VerificationWithDetails['status']) => {
    const configs = {
      success: { bg: 'bg-green-100', text: 'text-green-800', label: '已核销' },
      failed: { bg: 'bg-red-100', text: 'text-red-800', label: '核销失败' },
      refunded: { bg: 'bg-gray-100', text: 'text-gray-800', label: '已退款' },
    };
    const config = configs[status];
    return (
      <span class={`px-2 py-1 text-xs font-medium rounded-full ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const successCount = verificationsData.value.verifications.filter((v) => v.status === 'success').length;
  const refundedCount = verificationsData.value.verifications.filter((v) => v.status === 'refunded').length;

  return (
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">核销记录</h1>
          <p class="text-gray-600 text-sm mt-1">核销历史 · 状态回查 · 退款管理</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-green-600">{successCount}</div>
          <div class="text-gray-500 text-sm mt-1">已核销</div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-gray-600">{refundedCount}</div>
          <div class="text-gray-500 text-sm mt-1">已退款</div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-blue-600">
            {verificationsData.value.verifications.length}
          </div>
          <div class="text-gray-500 text-sm mt-1">总记录</div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border p-4">
        <div class="flex flex-col sm:flex-row gap-4">
          <div class="flex-1">
            <input
              type="text"
              placeholder="搜索车牌号或车主姓名..."
              value={state.searchText}
              onInput$={(e) => (state.searchText = (e.target as HTMLInputElement).value)}
              class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={state.filterStatus}
            onChange$={(e) => (state.filterStatus = (e.target as HTMLSelectElement).value)}
            class="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部状态</option>
            <option value="success">已核销</option>
            <option value="refunded">已退款</option>
            <option value="failed">核销失败</option>
          </select>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
        {filteredVerifications.length === 0 ? (
          <div class="text-center py-16 text-gray-400">
            <div class="text-4xl mb-2">📋</div>
            <p>暂无核销记录</p>
          </div>
        ) : (
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    车牌号
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    车主
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    卡类型
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    服务类型
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    核销时间
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                {filteredVerifications.map((verification) => (
                  <tr 
                    key={verification.id} 
                    class="hover:bg-gray-50 transition-colors"
                  >
                    <td class="px-6 py-4 whitespace-nowrap">
                      <span class="font-mono font-bold">{verification.license_plate}</span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap hidden sm:table-cell">
                      <div class="text-sm text-gray-900">{verification.member_name}</div>
                      <div class="text-xs text-gray-500">{verification.member_phone}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                      <span class="text-sm text-blue-600">{verification.card_type}</span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                      <span class="text-sm text-gray-900">{verification.service_type}</span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                      <div class="text-sm text-gray-900">
                        {new Date(verification.verified_at).toLocaleDateString('zh-CN')}
                      </div>
                      <div class="text-xs text-gray-500">
                        {new Date(verification.verified_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(verification.status)}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick$={() => {
                          state.selectedVerification = verification;
                          state.showDetailModal = true;
                        }}
                        class="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        详情
                      </button>
                      {isAdmin && verification.status === 'success' && (
                        <button
                          onClick$={() => {
                            state.selectedVerification = verification;
                            state.refundNotes = '';
                            state.showRefundModal = true;
                          }}
                          class="text-red-600 hover:text-red-900"
                        >
                          退款
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {state.showDetailModal && state.selectedVerification && (
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl max-w-lg w-full">
            <div class="px-6 py-4 border-b flex items-center justify-between">
              <h2 class="text-lg font-bold">核销详情</h2>
              <button
                onClick$={() => {
                  state.showDetailModal = false;
                  state.selectedVerification = null;
                }}
                class="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div class="bg-gray-50 rounded-lg p-3">
                  <div class="text-xs text-gray-500">车牌号</div>
                  <div class="font-mono font-bold">{state.selectedVerification.license_plate}</div>
                </div>
                <div class="bg-gray-50 rounded-lg p-3">
                  <div class="text-xs text-gray-500">车主</div>
                  <div class="font-medium">{state.selectedVerification.member_name}</div>
                </div>
                <div class="bg-gray-50 rounded-lg p-3">
                  <div class="text-xs text-gray-500">卡类型</div>
                  <div class="font-medium text-blue-600">{state.selectedVerification.card_type}</div>
                </div>
                <div class="bg-gray-50 rounded-lg p-3">
                  <div class="text-xs text-gray-500">服务类型</div>
                  <div class="font-medium">{state.selectedVerification.service_type}</div>
                </div>
              </div>
              <div class="space-y-2 text-sm">
                <div class="flex justify-between">
                  <span class="text-gray-500">联系电话</span>
                  <span class="font-medium">{state.selectedVerification.member_phone}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">核销时间</span>
                  <span class="font-medium">
                    {new Date(state.selectedVerification.verified_at).toLocaleString('zh-CN')}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-500">状态</span>
                  {getStatusBadge(state.selectedVerification.status)}
                </div>
              </div>
              {state.selectedVerification.notes && (
                <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div class="text-sm font-medium text-yellow-800 mb-1">备注</div>
                  <div class="text-sm text-yellow-700">{state.selectedVerification.notes}</div>
                </div>
              )}
            </div>
            <div class="px-6 py-4 border-t flex justify-end">
              <button
                onClick$={() => {
                  state.showDetailModal = false;
                  state.selectedVerification = null;
                }}
                class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {state.showRefundModal && state.selectedVerification && (
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl max-w-md w-full">
            <div class="px-6 py-4 border-b">
              <h2 class="text-lg font-bold text-red-600">确认退款</h2>
            </div>
            <div class="p-6 space-y-4">
              <div class="bg-red-50 border border-red-200 rounded-lg p-4">
                <div class="text-sm text-red-800">
                  <p class="font-medium mb-2">即将对以下记录执行退款操作：</p>
                  <ul class="space-y-1 text-red-700">
                    <li>车牌号：<span class="font-mono font-bold">{state.selectedVerification.license_plate}</span></li>
                    <li>车主：{state.selectedVerification.member_name}</li>
                    <li>服务：{state.selectedVerification.service_type}</li>
                  </ul>
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">退款备注</label>
                <textarea
                  value={state.refundNotes}
                  onInput$={(e) => (state.refundNotes = (e.target as HTMLTextAreaElement).value)}
                  rows={3}
                  placeholder="请输入退款原因..."
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500"
                ></textarea>
              </div>
              {refundAction.value?.error && (
                <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {refundAction.value.error}
                </div>
              )}
            </div>
            <div class="px-6 py-4 border-t flex justify-end space-x-3">
              <button
                onClick$={() => {
                  state.showRefundModal = false;
                  state.selectedVerification = null;
                }}
                class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick$={async () => {
                  await refundAction.submit({
                    id: state.selectedVerification!.id.toString(),
                    notes: state.refundNotes,
                  });
                  if (refundAction.value?.success) {
                    state.showRefundModal = false;
                    state.selectedVerification = null;
                    nav('/verifications');
                  }
                }}
                disabled={refundAction.isRunning}
                class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {refundAction.isRunning ? '处理中...' : '确认退款'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
