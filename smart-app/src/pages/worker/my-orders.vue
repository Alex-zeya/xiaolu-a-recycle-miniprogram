<template>
  <view class="page">
    <uni-nav-bar title="已完成订单" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="archive-hero">
      <text class="hero-kicker">ORDER ARCHIVE</text>
      <text class="hero-title">已完成订单</text>
      <text class="hero-desc">按类型和时间快速查看回收记录</text>
    </view>
    <view class="tabs">
      <view class="tab" :class="{ active: orderType === 0 }" @click="switchType(0)">箱体回收</view>
      <view class="tab" :class="{ active: orderType === 1 }" @click="switchType(1)">上门回收</view>
      <view class="filter" @click="filterVisible = true">筛选</view>
    </view>

    <view class="period-tip">{{ activePeriodLabel }} · 仅展示已完成/已取消归档订单</view>

    <view v-if="loading" class="loading-state">
      <view class="loading-dot"></view>
      <text>加载中...</text>
    </view>

    <view v-else-if="orders.length" class="order-list">
      <view v-for="order in orders" :key="order.orderType + '-' + order.orderId" class="order-card" @click="goDetail(order)">
        <view class="order-header">
          <text class="order-no">{{ order.orderNo }}</text>
          <text class="status" :class="order.statusName === '已完成' ? 'done' : 'cancel'">{{ order.statusName }}</text>
        </view>
        <view class="meta">
          <text>地址：{{ order.address || order.fullAddress || '-' }}</text>
          <text>完成时间：{{ order.finishTime || '-' }}</text>
          <text v-if="orderType === 1">到账金额：¥{{ formatMoney(order.arrivalAmount || order.totalAmount) }}</text>
        </view>

        <view class="summary" v-if="order.details && order.details.length">
          <view v-for="detail in previewDetails(order)" :key="detail.typeName" class="detail-row">
            <text>{{ detail.typeName }} {{ formatQuantity(detail) }}{{ detail.unit }}</text>
            <text>¥{{ formatMoney(detail.amount) }}</text>
          </view>
        </view>

        <view v-if="expanded[order.orderId]" class="expanded">
          <view v-for="detail in order.details" :key="detail.typeName" class="settle-row">
            <text>{{ detail.typeName }}</text>
            <text>{{ formatQuantity(detail) }}{{ detail.unit }}</text>
            <text>{{ formatRate(detail.takeOffRate) }}</text>
            <text>¥{{ formatMoney(detail.amount) }}</text>
          </view>
        </view>

        <view class="footer">
          <text class="total">合计：¥{{ formatMoney(order.totalAmount) }}</text>
          <text class="expand" @click.stop="toggle(order)">{{ expanded[order.orderId] ? '收起品类' : '展开品类' }}</text>
        </view>
      </view>
    </view>
    <view v-else class="empty">暂无归档订单</view>

    <view v-if="filterVisible" class="mask" @click="filterVisible = false">
      <view class="drawer" @click.stop>
        <view class="drawer-title">时间筛选</view>
        <view class="period-list">
          <view v-for="period in periods" :key="period.days" class="period" :class="{ active: periodDays === period.days }" @click="selectPeriod(period.days)">
            {{ period.label }}
          </view>
        </view>
      </view>
      <view v-if="hasMore" class="load-more" @click="loadMore">{{ loadingMore ? '加载中...' : '加载更多' }}</view>
    </view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onMounted } from 'vue';
  import { onReachBottom } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const orders = ref([]);
  const orderType = ref(0);
  const periodDays = ref(30);
  const loading = ref(false);
  const loadingMore = ref(false);
  const filterVisible = ref(false);
  const expanded = ref({});
  const pageNum = ref(1);
  const pageSize = 20;
  const total = ref(0);
  const periods = [
    { label: '今天', days: 1 },
    { label: '近3天', days: 3 },
    { label: '近7天', days: 7 },
    { label: '近10天', days: 10 },
    { label: '近1个月', days: 30 },
  ];

  const activePeriodLabel = computed(() => periods.find((period) => period.days === periodDays.value)?.label || '近1个月');
  const hasMore = computed(() => orders.value.length < total.value);

  function token() {
    return uni.getStorageSync('worker_token');
  }

  function formatMoney(value) {
    return Number(value || 0).toFixed(2);
  }

  function formatQuantity(detail) {
    const value = detail.weight ?? detail.count ?? 0;
    const number = Number(value || 0);
    if (detail.typeCode === 0 || detail.unit === '个') {
      return Math.trunc(number).toString();
    }
    return floorTwo(number);
  }

  function floorTwo(value) {
    return (Math.floor(Number(value || 0) * 100) / 100).toFixed(2);
  }

  function formatRate(value) {
    const rate = Number(value || 0);
    return `${(rate * 100).toFixed(0)}%`;
  }

  function previewDetails(order) {
    return expanded.value[order.orderId] ? [] : (order.details || []).slice(0, 2);
  }

  async function load(reset = true) {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    if (reset) {
      pageNum.value = 1;
      loading.value = true;
    } else {
      if (loadingMore.value || !hasMore.value) return;
      loadingMore.value = true;
    }
    try {
      const res = await workerApi.completedOrders({ token: token(), orderType: orderType.value, periodDays: periodDays.value, pageNum: pageNum.value, pageSize });
      const rows = res.data.list || [];
      total.value = Number(res.data.total || 0);
      orders.value = reset ? rows : orders.value.concat(rows);
    } finally {
      loading.value = false;
      loadingMore.value = false;
    }
  }

  function loadMore() {
    if (!hasMore.value || loading.value || loadingMore.value) return;
    pageNum.value += 1;
    load(false);
  }

  function switchType(type) {
    orderType.value = type;
    expanded.value = {};
    load(true);
  }

  function applyFilter() {
    filterVisible.value = false;
    expanded.value = {};
    load(true);
  }

  function selectPeriod(days) {
    periodDays.value = days;
    applyFilter();
  }

  function toggle(order) {
    expanded.value = { ...expanded.value, [order.orderId]: !expanded.value[order.orderId] };
  }

  function goDetail(order) {
    uni.navigateTo({ url: `/pages/worker/order-detail?orderType=${order.orderType}&orderId=${order.orderId}` });
  }

  function goBack() {
    uni.navigateBack();
  }

  onMounted(() => load(true));
  onReachBottom(loadMore);
</script>

<style>
  .page { min-height: 100vh; background: linear-gradient(180deg, #f1fff7 0%, #f7f2e5 48%, #f7f7f7 100%); }
  .archive-hero { position: relative; overflow: hidden; margin: 22rpx 24rpx 20rpx; padding: 34rpx 30rpx; border-radius: 32rpx; background: linear-gradient(135deg, #e6f6ff 0%, #e7ffe4 58%, #fff6d8 100%); box-shadow: 0 16rpx 36rpx rgba(77, 111, 70, .1); }
  .archive-hero::after { content: ''; position: absolute; right: -58rpx; top: -70rpx; width: 200rpx; height: 200rpx; border-radius: 50%; background: rgba(24, 200, 121, .22); }
  .hero-kicker { display: block; color: #55ad78; font-size: 20rpx; letter-spacing: 4rpx; font-weight: 900; }
  .hero-title { display: block; margin-top: 8rpx; color: #15291d; font-size: 38rpx; font-weight: 900; }
  .hero-desc { display: block; margin-top: 10rpx; color: #718077; font-size: 24rpx; }
  .tabs { display: flex; align-items: center; margin: 0 24rpx; background: #fff; padding: 8rpx; border-radius: 28rpx; box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab { flex: 1; text-align: center; padding: 22rpx 0; color: #7d8a80; font-size: 27rpx; border-radius: 22rpx; font-weight: 700; }
  .tab.active { color: #fff; font-weight: 900; background: linear-gradient(135deg, #1f2c24, #49633c); }
  .filter { padding: 14rpx 22rpx; border-radius: 28rpx; background: #effff5; color: #188e50; font-size: 24rpx; font-weight: 800; }
  .period-tip { margin: 22rpx 24rpx 4rpx; color: #8b998f; font-size: 24rpx; }
  .order-list { padding: 16rpx 20rpx 40rpx; }
  .loading-state { display: flex; flex-direction: column; align-items: center; gap: 18rpx; margin-top: 150rpx; color: #8b998f; font-size: 26rpx; }
  .loading-dot { width: 54rpx; height: 54rpx; border: 6rpx solid #dbe9de; border-top-color: #18a763; border-radius: 50%; animation: spin .8s linear infinite; }
  .order-card { background: #fff; border-radius: 28rpx; padding: 26rpx; margin-bottom: 20rpx; box-shadow: 0 14rpx 34rpx rgba(74, 90, 68, .08); }
  .order-header, .footer, .detail-row { display: flex; justify-content: space-between; align-items: center; }
  .order-no { color: #26342b; font-size: 30rpx; font-weight: 900; }
  .status { padding: 6rpx 16rpx; border-radius: 999rpx; font-size: 22rpx; }
  .status.done { background: #e8f8ef; color: #188e50; }
  .status.cancel { background: #f2f2f2; color: #777; }
  .meta { display: flex; flex-direction: column; gap: 8rpx; margin-top: 18rpx; color: #758076; font-size: 24rpx; }
  .summary { margin-top: 20rpx; padding-top: 16rpx; border-top: 2rpx dashed #e5efe7; }
  .detail-row { color: #4f493c; font-size: 25rpx; padding: 8rpx 0; }
  .expanded { margin-top: 20rpx; padding: 18rpx; border-radius: 20rpx; background: #f8fbf7; }
  .settle-row { display: grid; grid-template-columns: 1.2fr .9fr .7fr .9fr; gap: 10rpx; padding: 10rpx 0; color: #5d543f; font-size: 23rpx; }
  .footer { margin-top: 20rpx; }
  .total { color: #b07000; font-size: 30rpx; font-weight: 900; }
  .expand { color: #188e50; font-size: 24rpx; font-weight: 800; }
  .empty { text-align: center; color: #9b927e; margin-top: 180rpx; }
  .load-more { text-align: center; color: #188e50; font-size: 24rpx; font-weight: 800; padding: 24rpx 0 8rpx; }
  .mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; background: rgba(0,0,0,.45); display: flex; align-items: flex-end; z-index: 99; }
  .drawer { width: 100%; max-width: 100vw; box-sizing: border-box; background: #fff; border-radius: 30rpx 30rpx 0 0; padding: 34rpx; }
  .drawer-title { font-size: 34rpx; font-weight: 800; color: #2b281f; }
  .period-list { margin-top: 24rpx; }
  .period { padding: 24rpx 8rpx; border-bottom: 2rpx solid #f3ead6; color: #665b45; }
  .period.active { color: #a76b00; font-weight: 800; }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
