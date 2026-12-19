<template>
  <view class="page">
    <uni-nav-bar title="申报记录" :border="false" :status-bar="true" left-icon="back" right-text="历史记录" @click-left="goBack" @click-right="history" />
    <view class="tabs">
      <view v-for="tab in tabs" :key="tab.value" class="tab" :class="{ active: currentTab === tab.value }" @click="switchTab(tab.value)">{{ tab.label }}</view>
    </view>
    <view v-if="records.length" class="list">
      <view v-for="item in records" :key="item.errorOrderId" class="record-card" @click="goDetail(item)">
        <view class="card-head"><text class="report-no">{{ item.reportNo }}</text><text class="arrow">›</text></view>
        <view class="worker">申报人：{{ item.workerText || '-' }}</view>
        <view class="meta"><text>◷</text><text>{{ formatDateTime(item.reportTime) }}</text></view>
        <view class="meta"><text>⌖</text><text>{{ item.address || '-' }}</text></view>
      </view>
    </view>
    <view v-else class="empty">暂无{{ activeLabel }}申报记录</view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const tabs = [{ label: '已打回', value: 0 }, { label: '已申报', value: 1 }, { label: '已完成', value: 2 }];
  const currentTab = ref(2);
  const records = ref([]);
  const activeLabel = computed(() => tabs.find((tab) => tab.value === currentTab.value)?.label || '');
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
    const res = await workerApi.specialReportRecords({ token: token(), tabStatus: currentTab.value, pageNum: 1, pageSize: 50 });
    records.value = res.data?.list || [];
  }

  function switchTab(tab) { currentTab.value = tab; load(); }
  function goDetail(item) { uni.navigateTo({ url: `/pages/worker/special-report-detail?errorOrderId=${item.errorOrderId}` }); }
  function history() { uni.showToast({ icon: 'none', title: '已展示历史记录' }); }
  function goBack() { uni.navigateBack(); }
  onLoad((options) => { currentTab.value = Number(options?.tab ?? 2); load(); });
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 0 24rpx 48rpx; box-sizing: border-box; }
  .tabs { margin-top: 24rpx; }
  .tabs { display: flex; background: #fff; border-radius: 26rpx; padding: 8rpx; box-shadow: 0 12rpx 30rpx rgba(92, 70, 21, .08); }
  .tab { flex: 1; padding: 20rpx 0; text-align: center; border-radius: 20rpx; color: #756b58; font-size: 28rpx; }
  .tab.active { background: #f2ae1c; color: #fff; font-weight: 800; }
  .list { margin-top: 24rpx; }
  .record-card { margin-bottom: 22rpx; padding: 30rpx; border-radius: 28rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(92, 70, 21, .08); }
  .card-head { display: flex; justify-content: space-between; align-items: center; }
  .report-no { color: #27231b; font-size: 31rpx; font-weight: 800; }
  .arrow { color: #d0a338; font-size: 48rpx; line-height: 1; }
  .worker { margin-top: 14rpx; color: #4c4435; font-size: 26rpx; }
  .meta { display: flex; gap: 14rpx; margin-top: 14rpx; color: #716956; font-size: 25rpx; line-height: 1.5; }
  .meta text:first-child { color: #d49b10; }
  .empty { margin-top: 180rpx; text-align: center; color: #9b927e; }
</style>
