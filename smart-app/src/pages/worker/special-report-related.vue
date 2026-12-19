<template>
  <view class="page">
    <uni-nav-bar title="异常申报订单" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view v-if="records.length" class="list">
      <view v-for="item in records" :key="item.errorOrderId" class="record-card" @click="goDetail(item)">
        <view class="card-head"><text class="report-no">{{ item.reportNo }}</text><text class="arrow">›</text></view>
        <view class="worker">申报人：{{ item.workerText || '-' }}</view>
        <view class="meta"><text>申报时间：{{ formatDateTime(item.reportTime) }}</text></view>
        <view class="meta"><text>{{ item.address || '-' }}</text></view>
      </view>
    </view>
    <view v-else class="empty">暂无关联异常申报订单</view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const records = ref([]);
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
  async function load(options) {
    const res = await workerApi.relatedSpecialReportRecords({ token: token(), orderId: Number(options?.orderId || 0) });
    records.value = res.data || [];
  }
  function goDetail(item) { uni.navigateTo({ url: `/pages/worker/special-report-detail?errorOrderId=${item.errorOrderId}` }); }
  function goBack() { uni.navigateBack(); }
  onLoad(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 48rpx; box-sizing: border-box; }
  .record-card { margin-bottom: 22rpx; padding: 30rpx; border-radius: 28rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(92, 70, 21, .08); }
  .card-head { display: flex; justify-content: space-between; align-items: center; }
  .report-no { color: #27231b; font-size: 31rpx; font-weight: 800; }
  .arrow { color: #d0a338; font-size: 48rpx; line-height: 1; }
  .worker, .meta { margin-top: 14rpx; color: #625844; font-size: 25rpx; line-height: 1.5; }
  .empty { margin-top: 180rpx; text-align: center; color: #9b927e; }
</style>
