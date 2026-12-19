<template>
  <view class="eco-page page">
    <view class="filter-card">
      <view class="filter-row">
        <view class="filter-pill" @click="showTypeFilter = true">{{ currentTypeLabel }} <text>⌄</text></view>
        <view class="filter-pill" @click="showMonthFilter = true">{{ month || '全部月份' }} <text>⌄</text></view>
        <view class="overview-btn" @click="goOverview">概览</view>
      </view>
    </view>

    <view v-if="flows.length" class="flow-list">
      <view v-for="item in flows" :key="item.flowId" class="flow-item" @click="toggle(item)">
        <view class="flow-main">
          <view class="sign" :class="{ outgoing: item.direction !== 1 }"><image class="direction" src="/static/images/eco/arrow.png" /></view>
          <view class="flow-name">
            <text class="flow-title">{{ item.typeName || item.remark }}</text>
            <text class="flow-time">{{ formatTime(item.createTime) }}</text>
          </view>
          <view class="amount" :class="item.direction === 1 ? 'income' : 'expense'">{{ item.direction === 1 ? '+' : '-' }}{{ money(item.amount) }}</view>
        </view>
        <view v-if="opened[item.flowId]" class="flow-detail">
          <text>类型：{{ item.categoryName }}</text>
          <text>单号：{{ item.bizNo || '-' }}</text>
          <text>状态：{{ item.statusName || '已完成' }}</text>
          <text>余额：{{ money(item.balanceAfter) }}</text>
          <button v-if="item.transferPackageInfo" class="confirm-btn" @click.stop="confirmReceipt(item)">确认收款</button>
        </view>
      </view>
      <view v-if="hasMore" class="load-more" @click="loadMore">查看更多明细</view>
    </view>
    <view v-else class="empty"><image class="eco-empty-art" mode="aspectFit" src="/static/images/eco/coin.png" />暂无环保金明细</view>

    <view v-if="showTypeFilter" class="mask" @click="showTypeFilter = false">
      <view class="sheet" @click.stop>
        <view class="sheet-head"><text>选择查看类型</text><text class="close" @click="showTypeFilter = false">×</text></view>
        <view class="type-grid">
          <view v-for="item in typeOptions" :key="item.value" class="type-btn" :class="{ active: category === item.value }" @click="selectType(item)">{{ item.label }}</view>
        </view>
      </view>
    </view>

    <view v-if="showMonthFilter" class="mask" @click="showMonthFilter = false">
      <view class="sheet" @click.stop>
        <view class="sheet-head"><text>选择月份</text><text class="close" @click="showMonthFilter = false">×</text></view>
        <view class="month-actions">
          <view class="type-btn" :class="{ active: !month }" @click="selectMonth('')">全部月份</view>
          <picker mode="date" fields="month" :value="month || currentMonth" @change="onMonthChange">
            <view class="type-btn pick-month">选择指定月份</view>
          </picker>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const flows = ref([]);
  const category = ref(0);
  const month = ref('');
  const pageNum = ref(1);
  const pageSize = 20;
  const total = ref(0);
  const opened = ref({});
  const showTypeFilter = ref(false);
  const showMonthFilter = ref(false);
  const typeOptions = [
    { label: '全部', value: 0 }, { label: '回收订单', value: 1 },
    { label: '环保金兑换', value: 4 }, { label: '其他', value: 5 },
  ];

  const currentTypeLabel = computed(() => typeOptions.find((item) => item.value === category.value)?.label || '全部环保金类型');
  const currentMonth = computed(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
  const hasMore = computed(() => flows.value.length < total.value);

  function token() { return uni.getStorageSync('customer_token'); }
  function money(v) { return Number(v || 0).toFixed(2); }
  function formatTime(value) { return value ? String(value).replace('T', ' ').slice(0, 16) : ''; }

  onLoad((options) => {
    if (options?.category) category.value = Number(options.category) || 0;
    if (options?.month) month.value = options.month;
  });
  onShow(loadData);

  async function loadData() {
    if (!token()) { uni.navigateTo({ url: '/pages/customer/login' }); return; }
    const res = await customerApi.envGold({ token: token(), pageNum: pageNum.value, pageSize, category: category.value || undefined, month: month.value || undefined });
    const rows = res.data?.flows || [];
    flows.value = pageNum.value === 1 ? rows : flows.value.concat(rows);
    total.value = Number(res.data?.total || 0);
  }

  function reload() { pageNum.value = 1; opened.value = {}; loadData(); }
  function selectType(item) { category.value = item.value; showTypeFilter.value = false; reload(); }
  function selectMonth(value) { month.value = value; showMonthFilter.value = false; reload(); }
  function onMonthChange(e) { month.value = e.detail.value; showMonthFilter.value = false; reload(); }
  function loadMore() { if (!hasMore.value) return; pageNum.value += 1; loadData(); }
  function toggle(item) { opened.value = { ...opened.value, [item.flowId]: !opened.value[item.flowId] }; }
  function goOverview() { uni.navigateTo({ url: `/pages/customer/env-gold-overview?month=${month.value || ''}` }); }

  async function confirmReceipt(item) {
    if (!item.transferPackageInfo) return;
    if (typeof wx === 'undefined' || !wx.requestMerchantTransfer) {
      uni.showToast({ icon: 'none', title: '当前微信版本不支持确认收款' });
      return;
    }
    try {
      await new Promise((resolve, reject) => {
        wx.requestMerchantTransfer({
          mchId: item.transferMchId,
          appId: wx.getAccountInfoSync().miniProgram.appId,
          package: item.transferPackageInfo,
          success: resolve,
          fail: reject,
        });
      });
      uni.showLoading({ title: '正在查询结果' });
      await customerApi.envGoldExchangeRefresh({ token: token(), withdrawId: item.withdrawId });
      uni.hideLoading();
      uni.showToast({ title: '收款处理中' });
      reload();
    } catch (e) {
      uni.hideLoading();
      uni.showToast({ icon: 'none', title: '收款未完成' });
    }
  }
</script>

<style scoped>
  .page { background: #fff; padding: 0 32rpx 44rpx; box-sizing: border-box; }
  .filter-card { padding: 24rpx 0; border-bottom: 1px solid var(--eco-line); }
  .filter-row { display: flex; gap: 16rpx; align-items: center; }
  .filter-pill { padding: 18rpx 20rpx; border-radius: 999rpx; background: var(--eco-tint); color: var(--eco-body); font-size: 25rpx; }
  .overview-btn { margin-left: auto; padding: 16rpx 24rpx; border-radius: 999rpx; background: #1c3955; color: #ffe18b; font-size: 26rpx; font-weight: 600; }
  .income { color: var(--eco-green); font-weight: 650; }
  .expense { color: #b86213; font-weight: 650; }
  .sign { display: flex; align-items: center; justify-content: center; width: 80rpx; height: 80rpx; background: #e0f5eb; border-radius: 50%; margin-right: 22rpx; flex-shrink: 0; }
  .direction { width: 44rpx; height: 44rpx; transform: rotate(135deg); }
  .outgoing { background: #ffedce; }
  .outgoing .direction { transform: rotate(-45deg); }
  .flow-name { flex: 1; min-width: 0; }
  .flow-item { padding: 30rpx 0; border-bottom: 1px solid var(--eco-line); }
  .flow-main { display: flex; justify-content: space-between; align-items: center; }
  .flow-title { display: block; color: var(--eco-ink); font-size: 29rpx; font-weight: 600; }
  .flow-time { display: block; margin-top: 8rpx; color: var(--eco-muted); font-size: 24rpx; }
  .amount { font-size: 36rpx; max-width: 44%; margin-left: 12rpx; }
  .flow-detail { margin-top: 18rpx; padding-top: 18rpx; border-top: 2rpx dashed var(--eco-line); display: flex; flex-direction: column; gap: 8rpx; color: var(--eco-body); font-size: 24rpx; }
  .confirm-btn { margin-top: 8rpx; height: 64rpx; line-height: 64rpx; border-radius: 999rpx; background: #1c3955; color: #ffe18b; font-size: 25rpx; font-weight: 650; }
  .load-more { margin: 26rpx 0 12rpx; text-align: center; color: var(--eco-accent); font-size: 26rpx; font-weight: 600; }
  .empty { margin-top: 120rpx; text-align: center; color: var(--eco-muted); font-size: 28rpx; }
  .mask { position: fixed; top: 0; left: 0; bottom: 0; right: 0; background: rgba(0,0,0,.35); display: flex; align-items: flex-end; z-index: 10; }
  .sheet { width: 100%; padding: 30rpx 30rpx calc(30rpx + env(safe-area-inset-bottom)); border-radius: 34rpx 34rpx 0 0; background: #fff; box-sizing: border-box; }
  .sheet-head { display: flex; justify-content: space-between; color: var(--eco-ink); font-size: 32rpx; font-weight: 650; }
  .close { color: var(--eco-muted); font-size: 42rpx; }
  .type-grid { margin-top: 28rpx; display: flex; flex-wrap: wrap; gap: 18rpx; }
  .month-actions { margin-top: 28rpx; display: flex; flex-direction: column; gap: 18rpx; }
  .type-grid .type-btn { width: calc(50% - 10rpx); }
  .type-btn { padding: 22rpx 0; border-radius: 18rpx; background: var(--eco-canvas); color: var(--eco-body); text-align: center; font-size: 27rpx; }
  .pick-month { color: #1c3955; font-weight: 600; }
  .type-btn.active { background: var(--eco-accent); color: #fff; font-weight: 650; }
</style>
