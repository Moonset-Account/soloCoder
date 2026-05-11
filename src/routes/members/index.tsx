import { component$, useStore, useVisibleTask$, $ } from '@builder.io/qwik';
import { useNavigate } from '@builder.io/qwik-city';
import { useMembersLoader, useCreateMemberAction, useUpdateMemberAction } from '~/routes/api/members/index.get';
import type { User, Member } from '~/lib/types';

export default component$(() => {
  const membersData = useMembersLoader();
  const createAction = useCreateMemberAction();
  const updateAction = useUpdateMemberAction();
  const nav = useNavigate();

  const state = useStore<{
    currentUser: User | null;
    showCreateModal: boolean;
    showEditModal: boolean;
    selectedMember: Member | null;
    searchText: string;
    filterCardType: string;
    formData: {
      name: string;
      phone: string;
      license_plate: string;
      card_type: string;
      total_uses: string;
      expire_date: string;
    };
  }>({
    currentUser: null,
    showCreateModal: false,
    showEditModal: false,
    selectedMember: null,
    searchText: '',
    filterCardType: 'all',
    formData: {
      name: '',
      phone: '',
      license_plate: '',
      card_type: '月卡',
      total_uses: '10',
      expire_date: '',
    },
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

  const filteredMembers = membersData.value.members.filter((m) => {
    const matchesCardType = state.filterCardType === 'all' || m.card_type === state.filterCardType;
    const matchesSearch = !state.searchText || 
      m.license_plate.toLowerCase().includes(state.searchText.toLowerCase()) ||
      m.name.toLowerCase().includes(state.searchText.toLowerCase()) ||
      m.phone.includes(state.searchText);
    return matchesCardType && matchesSearch;
  });

  const getUsagePercentage = (member: Member) => {
    if (member.total_uses === 0) return 0;
    const used = member.total_uses - member.remaining_uses;
    return Math.round((used / member.total_uses) * 100);
  };

  const getCardTypeColor = (cardType: string) => {
    const colors: Record<string, string> = {
      '月卡': 'bg-blue-100 text-blue-800',
      '季卡': 'bg-purple-100 text-purple-800',
      '年卡': 'bg-yellow-100 text-yellow-800',
      '次卡': 'bg-green-100 text-green-800',
    };
    return colors[cardType] || 'bg-gray-100 text-gray-800';
  };

  const openCreateModal = $(() => {
    state.formData = {
      name: '',
      phone: '',
      license_plate: '',
      card_type: '月卡',
      total_uses: '10',
      expire_date: '',
    };
    state.showCreateModal = true;
  });

  const openEditModal = $((member: Member) => {
    state.selectedMember = member;
    state.formData = {
      name: member.name,
      phone: member.phone,
      license_plate: member.license_plate,
      card_type: member.card_type,
      total_uses: member.total_uses.toString(),
      expire_date: member.expire_date ? new Date(member.expire_date).toISOString().split('T')[0] : '',
    };
    state.showEditModal = true;
  });

  const totalMembers = membersData.value.members.length;
  const activeMembers = membersData.value.members.filter((m) => m.remaining_uses > 0).length;

  return (
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">会员管理</h1>
          <p class="text-gray-600 text-sm mt-1">会员卡管理 · 余额查询 · 开卡充值</p>
        </div>
        {isAdmin && (
          <button
            onClick$={openCreateModal}
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <span>+</span>
            <span>开卡</span>
          </button>
        )}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-blue-600">{totalMembers}</div>
          <div class="text-gray-500 text-sm mt-1">总会员数</div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-green-600">{activeMembers}</div>
          <div class="text-gray-500 text-sm mt-1">有效会员</div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-orange-600">
            {membersData.value.members.reduce((sum, m) => sum + m.remaining_uses, 0)}
          </div>
          <div class="text-gray-500 text-sm mt-1">剩余总次数</div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border">
          <div class="text-3xl font-bold text-purple-600">
            {membersData.value.members.filter((m) => 
              m.expire_date && new Date(m.expire_date) < new Date()
            ).length}
          </div>
          <div class="text-gray-500 text-sm mt-1">已过期</div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border p-4">
        <div class="flex flex-col sm:flex-row gap-4">
          <div class="flex-1">
            <input
              type="text"
              placeholder="搜索车牌号、姓名或电话..."
              value={state.searchText}
              onInput$={(e) => (state.searchText = (e.target as HTMLInputElement).value)}
              class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={state.filterCardType}
            onChange$={(e) => (state.filterCardType = (e.target as HTMLSelectElement).value)}
            class="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部卡类型</option>
            <option value="月卡">月卡</option>
            <option value="季卡">季卡</option>
            <option value="年卡">年卡</option>
            <option value="次卡">次卡</option>
          </select>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
        {filteredMembers.length === 0 ? (
          <div class="text-center py-16 text-gray-400">
            <div class="text-4xl mb-2">👥</div>
            <p>暂无会员数据</p>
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
                    电话
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    卡类型
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    使用情况
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden xl:table-cell">
                    有效期
                  </th>
                  <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                {filteredMembers.map((member) => {
                  const usagePercent = getUsagePercentage(member);
                  const isExpired = member.expire_date && new Date(member.expire_date) < new Date();
                  const isLowBalance = member.remaining_uses <= 2;

                  return (
                    <tr 
                      key={member.id} 
                      class={`hover:bg-gray-50 transition-colors ${
                        isExpired ? 'bg-red-50' : isLowBalance ? 'bg-yellow-50' : ''
                      }`}
                    >
                      <td class="px-6 py-4 whitespace-nowrap">
                        <div class="flex items-center space-x-2">
                          <span class="font-mono font-bold">{member.license_plate}</span>
                          {isExpired && (
                            <span class="px-1.5 py-0.5 text-xs bg-red-100 text-red-800 rounded">已过期</span>
                          )}
                          {isLowBalance && !isExpired && (
                            <span class="px-1.5 py-0.5 text-xs bg-yellow-100 text-yellow-800 rounded">余额低</span>
                          )}
                        </div>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap hidden sm:table-cell">
                        <div class="text-sm text-gray-900">{member.name}</div>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                        <span class="text-sm text-gray-900">{member.phone}</span>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap">
                        <span class={`px-2 py-1 text-xs font-medium rounded-full ${getCardTypeColor(member.card_type)}`}>
                          {member.card_type}
                        </span>
                      </td>
                      <td class="px-6 py-4 hidden lg:table-cell">
                        <div class="flex items-center space-x-3">
                          <div class="flex-1 max-w-[100px]">
                            <div class="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                class={`h-2 rounded-full transition-all ${
                                  usagePercent >= 80 ? 'bg-red-500' : 
                                  usagePercent >= 50 ? 'bg-yellow-500' : 'bg-green-500'
                                }`}
                                style={{ width: `${usagePercent}%` }}
                              />
                            </div>
                          </div>
                          <span class="text-sm text-gray-600 whitespace-nowrap">
                            {member.remaining_uses}/{member.total_uses}
                          </span>
                        </div>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap hidden xl:table-cell">
                        {member.expire_date ? (
                          <span class={`text-sm ${isExpired ? 'text-red-600' : 'text-gray-900'}`}>
                            {new Date(member.expire_date).toLocaleDateString('zh-CN')}
                          </span>
                        ) : (
                          <span class="text-sm text-gray-400">长期有效</span>
                        )}
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {isAdmin && (
                          <button
                            onClick$={() => openEditModal(member)}
                            class="text-blue-600 hover:text-blue-900"
                          >
                            编辑
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {state.showCreateModal && (
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div class="px-6 py-4 border-b flex items-center justify-between">
              <h2 class="text-lg font-bold">新开会员卡</h2>
              <button
                onClick$={() => (state.showCreateModal = false)}
                class="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit$={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                await createAction.submit(formData);
                if (createAction.value?.success) {
                  state.showCreateModal = false;
                  nav('/members');
                }
              }}
              class="p-6 space-y-4"
            >
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">车主姓名 *</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={state.formData.name}
                  onInput$={(e) => (state.formData.name = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="请输入车主姓名"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">联系电话 *</label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={state.formData.phone}
                  onInput$={(e) => (state.formData.phone = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="请输入联系电话"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">车牌号 *</label>
                <input
                  type="text"
                  name="license_plate"
                  required
                  value={state.formData.license_plate}
                  onInput$={(e) => (state.formData.license_plate = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                  placeholder="例如：京A12345"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">卡类型 *</label>
                <select
                  name="card_type"
                  value={state.formData.card_type}
                  onChange$={(e) => {
                    state.formData.card_type = (e.target as HTMLSelectElement).value;
                    const defaults: Record<string, string> = {
                      '月卡': '10',
                      '季卡': '30',
                      '年卡': '100',
                      '次卡': '5',
                    };
                    state.formData.total_uses = defaults[state.formData.card_type] || '10';
                  }}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="月卡">月卡 (10次)</option>
                  <option value="季卡">季卡 (30次)</option>
                  <option value="年卡">年卡 (100次)</option>
                  <option value="次卡">次卡 (5次)</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">总次数 *</label>
                <input
                  type="number"
                  name="total_uses"
                  required
                  min="1"
                  value={state.formData.total_uses}
                  onInput$={(e) => (state.formData.total_uses = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">有效期</label>
                <input
                  type="date"
                  name="expire_date"
                  value={state.formData.expire_date}
                  onInput$={(e) => (state.formData.expire_date = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <p class="text-xs text-gray-400 mt-1">留空表示长期有效</p>
              </div>
              {createAction.value?.error && (
                <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {createAction.value.error}
                </div>
              )}
              <div class="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick$={() => (state.showCreateModal = false)}
                  class="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={createAction.isRunning}
                  class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {createAction.isRunning ? '创建中...' : '开卡'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {state.showEditModal && state.selectedMember && (
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div class="px-6 py-4 border-b flex items-center justify-between">
              <h2 class="text-lg font-bold">编辑会员信息</h2>
              <button
                onClick$={() => {
                  state.showEditModal = false;
                  state.selectedMember = null;
                }}
                class="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit$={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                formData.append('id', state.selectedMember!.id.toString());
                await updateAction.submit(formData);
                if (updateAction.value?.success) {
                  state.showEditModal = false;
                  state.selectedMember = null;
                  nav('/members');
                }
              }}
              class="p-6 space-y-4"
            >
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">车主姓名</label>
                <input
                  type="text"
                  name="name"
                  value={state.formData.name}
                  onInput$={(e) => (state.formData.name = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">联系电话</label>
                <input
                  type="tel"
                  name="phone"
                  value={state.formData.phone}
                  onInput$={(e) => (state.formData.phone = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">卡类型</label>
                <select
                  name="card_type"
                  value={state.formData.card_type}
                  onChange$={(e) => (state.formData.card_type = (e.target as HTMLSelectElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="月卡">月卡</option>
                  <option value="季卡">季卡</option>
                  <option value="年卡">年卡</option>
                  <option value="次卡">次卡</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">剩余次数</label>
                <input
                  type="number"
                  name="remaining_uses"
                  min="0"
                  value={state.selectedMember.remaining_uses}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <p class="text-xs text-gray-400 mt-1">当前总次数: {state.selectedMember.total_uses}</p>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">有效期</label>
                <input
                  type="date"
                  name="expire_date"
                  value={state.formData.expire_date}
                  onInput$={(e) => (state.formData.expire_date = (e.target as HTMLInputElement).value)}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {updateAction.value?.error && (
                <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {updateAction.value.error}
                </div>
              )}
              <div class="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick$={() => {
                    state.showEditModal = false;
                    state.selectedMember = null;
                  }}
                  class="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={updateAction.isRunning}
                  class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {updateAction.isRunning ? '保存中...' : '保存'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
});
