<template>
  <view class="eco-page page">
    <view class="top-card">
      <view class="report-heading">
        <view class="overview-title">收支概览</view>
        <view class="month-pill" @click="showMonthFilter = true">{{ month || '全部月份' }} ⌄</view>
      </view>
      <view class="proportions" aria-hidden="true">
        <view class="earned" :style="{ width: incomeShare }"></view>
        <view class="spent" :style="{ width: expenseShare }"></view>
      </view>
      <view class="summary-grid">
        <view><text>收入</text><text class="income">+{{ money(totalIncome) }}</text></view>
        <view><text>支出</text><text class="expense">-{{ money(totalExpense) }}</text></view>
        <view><text>本期变化</text><text :class="Number(netAmount) >= 0 ? 'income' : 'expense'">{{ signed(netAmount) }}</text></view>
      </view>
    </view>
    <view v-for="group in decoratedGroups" :key="group.category" class="group-card" @click="goDetail(group.category)">
      <view class="group-head"><text>{{ group.title }}</text><view class="amount-pair"><text v-if="incomeOf(group) > 0" class="income">+{{ money(group.income) }}</text><text v-if="expenseOf(group) > 0" class="expense">-{{ money(group.expense) }}</text></view></view>
      <view v-for="item in group.items" :key="item.name" class="item-row"><text>{{ item.name }}</text><view class="amount-pair"><text v-if="incomeOf(item) > 0" class="income">+{{ money(item.income) }}</text><text v-if="expenseOf(item) > 0" class="expense">-{{ money(item.expense) }}</text></view></view>
      <view class="detail-link">查看{{ group.name }}明细 ></view>
    </view>

    <view v-if="showMonthFilter" class="mask" @click="showMonthFilter = false">
      <view class="sheet" @click.stop>
        <view class="sheet-head"><text>选择月份</text><text class="close" @click="showMonthFilter = false">×</text></view>
        <view class="month-actions">
          <view class="month-btn" :class="{ active: !month }" @click="selectMonth('')">全部月份</view>
          <picker mode="date" fields="month" :value="month || currentMonth" @change="onMonthChange">
            <view class="month-btn pick-month">选择指定月份</view>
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

  const month = ref('');
  const totalIncome = ref('0.00');
  const totalExpense = ref('0.00');
  const groups = ref([]);
  const showMonthFilter = ref(false);
  const currentMonth = computed(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
  const netAmount = computed(() => Number(totalIncome.value || 0) - Number(totalExpense.value || 0));
  // 比例条仅用于展示，空账期保留中性底色。
  const activity = computed(() => Math.abs(Number(totalIncome.value)) + Math.abs(Number(totalExpense.value)));
  const incomeShare = computed(() => (activity.value ? Math.abs(Number(totalIncome.value)) / activity.value * 100 : 0) + '%');
  const expenseShare = computed(() => (activity.value ? Math.abs(Number(totalExpense.value)) / activity.value * 100 : 0) + '%');
  const decoratedGroups = computed(() => groups.value.map((group) => ({ ...group, title: groupTitle(group) })));
  function token() { return uni.getStorageSync('customer_token'); }
  function money(v) { return Number(v || 0).toFixed(2); }
  function signed(v) { const n = Number(v || 0); return `${n >= 0 ? '+' : ''}${n.toFixed(2)}`; }
  function incomeOf(item) { return Number(item?.income || 0); }
  function expenseOf(item) { return Number(item?.expense || 0); }
  function groupTitle(group) {
    if (group.category === 1) return `${group.name}（赚取+${money(group.income)}）`;
    if (group.category === 2) return `${group.name}（获取奖励+${money(group.income)}）`;
    if (group.category === 3) return `${group.name}（消费-${money(group.expense)}）`;
    if (group.category === 4) return `${group.name}（提现-${money(group.expense)}${incomeOf(group) > 0 ? `，退回+${money(group.income)}` : ''}）`;
    return `${group.name}（收入+${money(group.income)}，支出-${money(group.expense)}）`;
  }
  onLoad((options) => { month.value = options?.month || ''; });
  onShow(loadData);
  async function loadData() {
    if (!token()) { uni.navigateTo({ url: '/pages/customer/login' }); return; }
    const res = await customerApi.envGoldOverview({ token: token(), month: month.value || undefined });
    totalIncome.value = res.data?.totalIncome || '0.00';
    totalExpense.value = res.data?.totalExpense || '0.00';
    groups.value = res.data?.groups || [];
  }
  function selectMonth(value) { month.value = value; showMonthFilter.value = false; loadData(); }
  function onMonthChange(e) { month.value = e.detail.value; showMonthFilter.value = false; loadData(); }
  function goDetail(category) { uni.navigateTo({ url: `/pages/customer/env-gold-detail?category=${category}&month=${month.value || ''}` }); }
</script>

<style scoped>
  .page { background: linear-gradient(#e2f5ea,#f5f7f3 470rpx); padding: 16rpx 30rpx 48rpx; }
  .top-card { padding: 22rpx 6rpx 34rpx; }
  .report-heading { display: flex; align-items: center; justify-content: space-between; }
  .month-pill { padding: 16rpx 22rpx; border-radius: 44rpx; background: white; color: #235747; font-size: 26rpx; }
  .overview-title { font-size: 44rpx; font-weight: 700; }
  .proportions { height: 40rpx; display: flex; border-radius: 10rpx; overflow: hidden; margin: 40rpx 0 26rpx; background: #dfe9e1; }
  .earned { background: #05815e; }
  .spent { background: #ffb054; }
  .summary-grid { display: flex; gap: 14rpx; }
  .summary-grid view { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4rpx; }
  .summary-grid text:first-child { color: var(--eco-body); font-size: 26rpx; }
  .summary-grid text:last-child { font-size: 34rpx; font-weight: 700; overflow-wrap: anywhere; }
  .group-card { margin-top: 20rpx; padding: 30rpx; border-radius: 26rpx; background: white; }
  .group-head { display: flex; justify-content: space-between; gap: 20rpx; color: var(--eco-ink); font-size: 30rpx; font-weight: 650; }
  .group-head text:first-child { flex: 1; }
  .amount-pair { display: flex; flex-direction: column; align-items: flex-end; gap: 4rpx; flex-shrink: 0; }
  .income { color: var(--eco-green); }
  .expense { color: #b86213; }
  .item-row { margin-top: 20rpx; display: flex; justify-content: space-between; color: var(--eco-body); font-size: 25rpx; }
  .detail-link { margin-top: 24rpx; padding-top: 20rpx; border-top: 2rpx dashed var(--eco-line); color: var(--eco-accent); font-size: 25rpx; font-weight: 600; text-align: right; }
  .mask { position: fixed; top: 0; left: 0; bottom: 0; right: 0; background: rgba(0,0,0,.35); display: flex; align-items: flex-end; z-index: 10; }
  .sheet { width: 100%; padding: 30rpx 30rpx calc(30rpx + env(safe-area-inset-bottom)); border-radius: 34rpx 34rpx 0 0; background: #fff; box-sizing: border-box; }
  .sheet-head { display: flex; justify-content: space-between; color: var(--eco-ink); font-size: 32rpx; font-weight: 650; }
  .close { color: var(--eco-muted); font-size: 42rpx; }
  .month-actions { margin-top: 28rpx; display: flex; flex-direction: column; gap: 18rpx; }
  .month-btn { padding: 22rpx 0; border-radius: 18rpx; background: var(--eco-canvas); color: var(--eco-body); text-align: center; font-size: 27rpx; }
  .month-btn.active { background: var(--eco-accent); color: #fff; font-weight: 650; }
  .pick-month { color: #1c3955; font-weight: 600; }
</style>
