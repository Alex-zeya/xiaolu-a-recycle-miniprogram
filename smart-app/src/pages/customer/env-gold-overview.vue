<template>
  <view class="page">
    <view class="top-card">
      <view class="month-pill" @click="showMonthFilter = true">{{ month || '全部月份' }} ⌄</view>
      <view class="overview-title">收支概览</view>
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

<style>
  .page { min-height: 100vh; background: radial-gradient(circle at 18% 8%, rgba(133,216,182,.45), transparent 30%), linear-gradient(180deg, #fff8df, #f5f2ea 56%, #edf8f3); padding: 24rpx; box-sizing: border-box; }
  .top-card { padding: 32rpx; border-radius: 30rpx; background: linear-gradient(135deg, #182f29, #6a5120); color: #fff; box-shadow: 0 18rpx 38rpx rgba(37, 62, 51, .2); }
  .month-pill { display: inline-block; padding: 12rpx 22rpx; border-radius: 999rpx; background: rgba(255,255,255,.14); color: #ffdc68; font-size: 25rpx; }
  .overview-title { margin-top: 28rpx; color: #fff; font-size: 42rpx; font-weight: 900; }
  .summary-grid { margin-top: 24rpx; display: grid; grid-template-columns: repeat(3, 1fr); gap: 14rpx; }
  .summary-grid view { padding: 18rpx 14rpx; border-radius: 18rpx; background: rgba(255, 255, 255, .16); display: grid; gap: 10rpx; }
  .summary-grid text:first-child { color: rgba(255,255,255,.76); font-size: 23rpx; }
  .summary-grid text:last-child { font-size: 29rpx; font-weight: 900; }
  .group-card { margin-top: 22rpx; padding: 28rpx; border-radius: 26rpx; background: rgba(255,255,255,.96); box-shadow: 0 12rpx 28rpx rgba(93, 76, 30, .07); }
  .group-head { display: flex; justify-content: space-between; gap: 20rpx; color: #262217; font-size: 30rpx; font-weight: 900; }
  .group-head text:first-child { flex: 1; }
  .amount-pair { display: flex; flex-direction: column; align-items: flex-end; gap: 4rpx; flex-shrink: 0; }
  .income { color: #0aa46a; }
  .expense { color: #e48800; }
  .item-row { margin-top: 20rpx; display: flex; justify-content: space-between; color: #756b56; font-size: 25rpx; }
  .detail-link { margin-top: 24rpx; padding-top: 20rpx; border-top: 2rpx dashed #efe2bf; color: #0b8b67; font-size: 25rpx; font-weight: 800; text-align: right; }
  .mask { position: fixed; inset: 0; background: rgba(0,0,0,.35); display: flex; align-items: flex-end; z-index: 10; }
  .sheet { width: 100%; padding: 30rpx; border-radius: 34rpx 34rpx 0 0; background: #fff; box-sizing: border-box; }
  .sheet-head { display: flex; justify-content: space-between; color: #29251b; font-size: 32rpx; font-weight: 900; }
  .close { color: #9b917c; font-size: 42rpx; }
  .month-actions { margin-top: 28rpx; display: grid; gap: 18rpx; }
  .month-btn { padding: 22rpx 0; border-radius: 18rpx; background: #f5f1e7; color: #6b604a; text-align: center; font-size: 27rpx; }
  .month-btn.active { background: #f2ae1c; color: #fff; font-weight: 900; }
  .pick-month { color: #17382f; font-weight: 800; }
</style>
