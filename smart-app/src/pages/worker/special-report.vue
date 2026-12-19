<template>
  <view class="page">
    <uni-nav-bar title="特殊订单申报" :border="false" :status-bar="true" left-icon="back" right-text="申报记录" @click-left="goBack" @click-right="goRecords" />
    <view class="hero-card">
      <view>
        <text class="hero-title">待申报订单</text>
        <text class="hero-desc">48小时内完成的取货订单可提交特殊情况申报</text>
        <text class="hero-desc muted">选择订单后填写异常重量、详细描述和异物照片</text>
      </view>
      <view class="record-link" @click="goRecords">
        <text>记录</text>
        <text class="record-arrow">›</text>
      </view>
    </view>
    <view v-if="orders.length" class="list">
      <view v-for="order in orders" :key="order.orderId" class="order-card" @click="goForm(order)">
        <view class="card-head">
          <text class="order-no">{{ order.orderNo }}</text>
          <text class="arrow">›</text>
        </view>
        <view class="meta"><text class="icon">◷</text><text>{{ formatDateTime(order.orderTime) }}</text></view>
        <view class="meta"><text class="icon">⌖</text><text>{{ order.address || '-' }}</text></view>
      </view>
    </view>
    <view v-else class="empty">暂无48小时内可申报订单</view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const orders = ref([]);
  function token() { return uni.getStorageSync('worker_token'); }
  function formatDateTime(value) {
    if (value === null || value === undefined || value === '') return '-';
    const text = String(value).trim();
    if (/^\d{14}$/.test(text)) return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)} ${text.slice(8, 10)}:${text.slice(10, 12)}:${text.slice(12, 14)}`;
    if (/^\d+$/.test(text)) {
      const date = new Date(Number(text) < 1e12 ? Number(text) * 1000 : Number(text));
      if (!Number.isNaN(date.getTime())) return localDateTime(date);
    }
    const normalized = text.replace('T', ' ').replace(/\//g, '-');
    return normalized.length >= 19 ? normalized.slice(0, 19) : normalized;
  }

  function localDateTime(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    const res = await workerApi.specialReportAvailableOrders({ token: token() });
    orders.value = res.data || [];
  }

  function goForm(order) { uni.navigateTo({ url: `/pages/worker/special-report-form?orderId=${order.orderId}` }); }
  function goRecords() { uni.navigateTo({ url: '/pages/worker/special-report-records' }); }
  function goBack() { uni.navigateBack(); }
  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 0 24rpx 48rpx; box-sizing: border-box; }
  .hero-card { display: flex; justify-content: space-between; align-items: center; gap: 24rpx; margin-top: 22rpx; padding: 30rpx; border-radius: 28rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(92, 70, 21, .08); }
  .hero-title { display: block; color: #282217; font-size: 34rpx; font-weight: 900; }
  .hero-desc { display: block; margin-top: 10rpx; color: #8f805f; font-size: 24rpx; line-height: 34rpx; }
  .hero-desc.muted { margin-top: 4rpx; color: #b19c6b; }
  .record-link { display: flex; align-items: center; justify-content: center; gap: 4rpx; flex-shrink: 0; min-width: 108rpx; height: 58rpx; padding: 0 12rpx; border-radius: 30rpx; background: #fff6dc; color: #9b6800; font-size: 24rpx; font-weight: 800; }
  .record-arrow { font-size: 34rpx; line-height: 1; }
  .list { margin-top: 24rpx; }
  .order-card { margin-bottom: 22rpx; padding: 30rpx; border-radius: 28rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(92, 70, 21, .08); }
  .card-head { display: flex; justify-content: space-between; align-items: center; }
  .order-no { color: #27231b; font-size: 32rpx; font-weight: 800; }
  .arrow { color: #d0a338; font-size: 48rpx; line-height: 1; }
  .meta { display: flex; gap: 14rpx; margin-top: 18rpx; color: #716956; font-size: 25rpx; line-height: 1.5; }
  .icon { color: #d49b10; width: 34rpx; flex-shrink: 0; }
  .empty { margin-top: 180rpx; text-align: center; color: #9b927e; font-size: 28rpx; }
</style>
