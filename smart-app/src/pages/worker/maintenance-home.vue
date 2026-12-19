<template>
  <view class="page">
    <uni-nav-bar title="首页" :border="false" :status-bar="true" />
    <view class="tabs">
      <view v-for="item in tabs" :key="item.status" class="tab" :class="{ active: currentStatus === item.status }" @click="switchTab(item.status)">{{ item.name }}</view>
    </view>

    <scroll-view scroll-y class="list" @scrolltolower="loadMore">
      <view v-for="order in orders" :key="order.faultOrderId" class="card">
        <view class="top"><text class="code">{{ deviceLabel(order) }}</text><text class="status">{{ order.statusName }}</text></view>
        <text class="address">{{ order.address || '暂无地址' }}</text>
        <view class="row"><text>故障时间</text><text>{{ formatTime(order.faultTime) }}</text></view>
        <view class="fault-tag">{{ order.faultReason || '-' }}</view>

        <template v-if="currentStatus === 1">
          <view class="note">挂起说明：{{ order.holdReason || '无' }}</view>
          <view class="row"><text>操作人</text><text>{{ order.holdWorkerName || '-' }}</text></view>
          <view class="row"><text>挂起时间</text><text>{{ formatTime(order.holdTime) }}</text></view>
        </template>

        <template v-if="currentStatus === 2">
          <view class="note">修复备注：{{ order.repairRemark || '无' }}</view>
          <view v-if="order.imageList && order.imageList.length" class="images">
            <image v-for="(img, index) in order.imageList" :key="img" :src="img" mode="aspectFill" @click="preview(order.imageList, index)" />
          </view>
          <view class="row"><text>处理人</text><text>{{ order.repairWorkerName || '系统' }}</text></view>
          <view class="row"><text>修复时间</text><text>{{ formatTime(order.repairTime) }}</text></view>
        </template>

        <view v-if="currentStatus !== 2" class="actions">
          <button v-if="currentStatus === 0" class="ghost" @click="goHold(order)">挂起</button>
          <button class="primary" @click="goRepair(order)">故障修复</button>
        </view>
      </view>
      <view class="empty" v-if="!loading && !orders.length">暂无工单</view>
      <view class="more">{{ loading ? '加载中...' : hasMore ? '上拉加载更多' : orders.length ? '没有更多了' : '' }}</view>
      <view class="list-bottom-spacer"></view>
    </scroll-view>

    <view class="bottom-tabs">
      <view class="bottom-item active"><view class="nav-icon home-icon"><view></view></view><text>首页</text></view>
      <view class="bottom-item" @click="goMine"><view class="nav-icon user-icon"><view class="user-head"></view><view class="user-body"></view></view><text>我的</text></view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const tabs = [{ name: '未修复', status: 0 }, { name: '挂起', status: 1 }, { name: '已修复', status: 2 }];
  const currentStatus = ref(0);
  const orders = ref([]);
  const pageNum = ref(1);
  const hasMore = ref(true);
  const loading = ref(false);

  function token() { return uni.getStorageSync('worker_token'); }
  function formatTime(value) { return value ? String(value).replace('T', ' ') : '-'; }
  function preview(urls, index) { uni.previewImage({ urls, current: index }); }

  async function load(reset = false) {
    if (!token()) { uni.redirectTo({ url: '/pages/worker/login' }); return; }
    if (loading.value || (!hasMore.value && !reset)) return;
    if (reset) { pageNum.value = 1; hasMore.value = true; orders.value = []; }
    loading.value = true;
    try {
      const res = await workerApi.maintenanceFaultOrders({ token: token(), status: currentStatus.value, pageNum: pageNum.value, pageSize: 10 });
      const list = res.data?.list || [];
      orders.value = reset ? list : orders.value.concat(list);
      hasMore.value = pageNum.value < Number(res.data?.pages || 0);
      pageNum.value += 1;
    } finally {
      loading.value = false;
    }
  }

  function deviceLabel(item) {
    const name = item?.deviceName || item?.siteCode || item?.deviceCode || '-';
    const siteCode = item?.siteCode;
    return name !== '-' && siteCode && siteCode !== name ? name + ' ' + siteCode : name;
  }

  function switchTab(status) { if (currentStatus.value !== status) { currentStatus.value = status; load(true); } }
  function loadMore() { load(false); }
  function goHold(order) { uni.navigateTo({ url: `/pages/worker/maintenance-hold?faultOrderId=${order.faultOrderId}` }); }
  function goRepair(order) { uni.navigateTo({ url: `/pages/worker/maintenance-repair?faultOrderId=${order.faultOrderId}` }); }
  function goMine() { uni.redirectTo({ url: '/pages/worker/maintenance-settings' }); }
  onShow(() => load(true));
</script>

<style>
  .page { height: 100vh; overflow: hidden; background: #f6f1e6; padding-bottom: 96rpx; box-sizing: border-box; color: #25231f; }
  .tabs { display: flex; gap: 12rpx; margin: 18rpx 24rpx; padding: 10rpx; border-radius: 24rpx; background: #fff; box-shadow: 0 12rpx 28rpx rgba(92,70,21,.08); }
  .tab { flex: 1; height: 66rpx; line-height: 66rpx; text-align: center; border-radius: 18rpx; color: #897c62; font-size: 27rpx; font-weight: 800; }
  .tab.active { background: #f2ae1c; color: #fff; }
  .list { height: calc(100vh - 196rpx); box-sizing: border-box; padding: 0 24rpx; }
  .card { margin-bottom: 22rpx; padding: 28rpx; border-radius: 22rpx; background: #fff; box-shadow: 0 14rpx 30rpx rgba(92,70,21,.08); }
  .top, .row, .actions { display: flex; align-items: center; justify-content: space-between; gap: 20rpx; }
  .code { color: #28241a; font-size: 34rpx; font-weight: 900; }
  .status { padding: 7rpx 16rpx; border-radius: 999rpx; background: #fff4d8; color: #b07000; font-size: 22rpx; font-weight: 800; }
  .address { display: block; margin-top: 14rpx; color: #645b49; font-size: 26rpx; line-height: 38rpx; }
  .row { margin-top: 14rpx; color: #8a7d64; font-size: 24rpx; }
  .row text:last-child { color: #4d4434; text-align: right; }
  .fault-tag { display: inline-block; margin-top: 18rpx; padding: 10rpx 18rpx; border-radius: 999rpx; background: #fff2e8; color: #c34f1d; font-size: 24rpx; font-weight: 800; }
  .note { margin-top: 18rpx; padding: 18rpx; border-radius: 16rpx; background: #f8f4ed; color: #5a503e; font-size: 25rpx; line-height: 38rpx; }
  .images { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 16rpx; }
  .images image { width: 132rpx; height: 132rpx; border-radius: 14rpx; }
  .actions { margin-top: 24rpx; }
  .actions button { flex: 1; height: 76rpx; line-height: 76rpx; border-radius: 38rpx; font-size: 28rpx; }
  .ghost { background: #fff; color: #b07000; border: 2rpx solid #f2ae1c; }
  .primary { background: #f2ae1c; color: #fff; }
  .empty, .more { text-align: center; color: #9a8f78; font-size: 26rpx; padding: 80rpx 0; }
  .more { padding: 20rpx 0 40rpx; }
  .list-bottom-spacer { height: calc(100rpx + env(safe-area-inset-bottom)); }
  .bottom-tabs { position: fixed; left: 0; right: 0; bottom: 0; display: flex; align-items: center; height: calc(90rpx + env(safe-area-inset-bottom)); box-sizing: border-box; background: #fff; border-top: 1rpx solid #f0e8d6; box-shadow: 0 -4rpx 14rpx rgba(92,70,21,.05); z-index: 20; }
  .bottom-item { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6rpx; color: #9a8f78; font-size: 20rpx; line-height: 28rpx; font-weight: 800; }
  .bottom-item.active { color: #d39000; }
  .nav-icon { position: relative; width: 44rpx; height: 44rpx; }
  .home-icon::before { content: ''; position: absolute; left: 12rpx; top: 4rpx; width: 16rpx; height: 16rpx; border-left: 5rpx solid currentColor; border-top: 5rpx solid currentColor; transform: rotate(45deg); border-radius: 3rpx; }
  .home-icon view { position: absolute; left: 9rpx; top: 24rpx; width: 16rpx; height: 14rpx; border: 5rpx solid currentColor; border-top: none; border-radius: 0 0 6rpx 6rpx; box-sizing: border-box; }
  .user-head { position: absolute; left: 10rpx; top: 2rpx; width: 24rpx; height: 24rpx; border-radius: 50%; background: currentColor; }
  .user-body { position: absolute; left: 2rpx; top: 28rpx; width: 40rpx; height: 16rpx; border-radius: 16rpx 16rpx 6rpx 6rpx; background: currentColor; }
</style>
