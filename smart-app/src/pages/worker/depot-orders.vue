<template>
  <view class="page">
    <uni-nav-bar title="我的交货单" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="order-list" v-if="orders.length > 0">
      <view class="order-card" v-for="o in orders" :key="o.deliveryId" @click="showDetail(o)">
        <view class="order-header">
          <text class="order-no">{{ o.deliveryNo }}</text>
          <text class="order-status" :class="o.status === 0 ? 'pending' : 'done'">{{ o.status === 0 ? '待入库' : '已入库' }}</text>
        </view>
        <text class="point-name">{{ o.pointName }}</text>
        <text class="total">总数量：{{ o.totalCount }}</text>
        <text class="time">{{ o.createTime }}</text>
      </view>
    </view>
    <view class="empty" v-else>
      <text>暂无交货单</text>
    </view>
    <view class="nav-bar">
      <text class="nav-item" @click="goDevices">我的回收机</text>
      <text class="nav-item active">我的交货单</text>
      <text class="nav-item" @click="goDelivery">交投点入库</text>
      <text class="nav-item" @click="goLogin">切换账号</text>
    </view>

    <uni-popup ref="detailPopup" type="center">
      <view class="popup-content" v-if="detailData">
        <text class="popup-title">交货单详情</text>
        <text class="popup-field">单号：{{ detailData.deliveryNo }}</text>
        <text class="popup-field">交投点：{{ detailData.pointName }}</text>
        <text class="popup-field">地址：{{ detailData.pointAddress }}</text>
        <text class="popup-field">状态：{{ detailData.status === 0 ? '待入库' : '已入库' }}</text>
        <view v-for="d in detailData.details" :key="d.typeCode" class="popup-detail-row">
          <text>{{ d.typeName }}：{{ formatQuantity(d) }}{{ d.unit }}</text>
        </view>
        <view v-if="detailData.images && detailData.images.length > 0" class="popup-images">
          <image v-for="img in detailData.images" :key="img.fileKey" class="popup-img" :src="img.fileUrl" mode="aspectFill" />
        </view>
        <button class="btn-close" @click="closeDetail">关闭</button>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const orders = ref([]);
  const detailData = ref(null);
  const detailPopup = ref(null);
  const pageNum = ref(1);
  const hasMore = ref(true);

  function getToken() { return uni.getStorageSync('worker_token'); }

  function formatQuantity(detail) {
    const number = Number(detail.count || 0);
    if (detail.unit === '个') return Math.trunc(number).toString();
    return (Math.floor(number * 100) / 100).toFixed(2);
  }

  async function loadOrders() {
    const token = getToken();
    if (!token) { uni.redirectTo({ url: '/pages/worker/login' }); return; }
    try {
      const res = await workerApi.myDepotDeliveries({ token, pageNum: pageNum.value, pageSize: 20 });
      const list = res.data?.list || [];
      orders.value = pageNum.value === 1 ? list : [...orders.value, ...list];
      hasMore.value = list.length >= 20;
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载失败' });
    }
  }

  async function showDetail(o) {
    const token = getToken();
    try {
      const res = await workerApi.depotDeliveryDetail({ token, deliveryId: o.deliveryId });
      detailData.value = res.data;
      detailPopup.value?.open();
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载详情失败' });
    }
  }

  function closeDetail() { detailPopup.value?.close(); }
  function goDevices() { uni.redirectTo({ url: '/pages/worker/my-devices' }); }
  function goDelivery() { uni.navigateTo({ url: '/pages/worker/depot-delivery' }); }
  function goLogin() { uni.redirectTo({ url: '/pages/worker/login' }); }
  function goBack() { uni.navigateBack(); }

  onShow(() => { pageNum.value = 1; loadOrders(); });
</script>

<style>
  .page { min-height: 100vh; background: #f5f5f5; padding-bottom: 120rpx; }
  .order-list { padding: 20rpx; }
  .order-card { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 16rpx; }
  .order-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
  .order-no { font-size: 28rpx; font-weight: bold; color: #333; }
  .order-status { font-size: 24rpx; padding: 4rpx 16rpx; border-radius: 8rpx; }
  .pending { background: #fff7e6; color: #fa8c16; }
  .done { background: #e8f8e8; color: #07c160; }
  .point-name { font-size: 26rpx; color: #666; display: block; margin-bottom: 8rpx; }
  .total { font-size: 24rpx; color: #999; display: block; margin-bottom: 4rpx; }
  .time { font-size: 22rpx; color: #ccc; display: block; }
  .empty { text-align: center; margin-top: 200rpx; color: #999; font-size: 28rpx; }
  .nav-bar { position: fixed; bottom: 0; left: 0; right: 0; background: #fff; display: flex; border-top: 2rpx solid #eee; }
  .nav-item { flex: 1; text-align: center; padding: 20rpx 0; font-size: 26rpx; color: #666; }
  .nav-item.active { color: #07c160; font-weight: bold; }
  .popup-content { background: #fff; border-radius: 16rpx; padding: 40rpx; width: 600rpx; max-height: 80vh; overflow-y: auto; }
  .popup-title { font-size: 32rpx; font-weight: bold; display: block; text-align: center; margin-bottom: 20rpx; }
  .popup-field { font-size: 26rpx; color: #666; display: block; margin-bottom: 8rpx; }
  .popup-detail-row { font-size: 26rpx; color: #333; padding: 6rpx 0; border-bottom: 2rpx solid #f0f0f0; }
  .popup-images { display: flex; flex-wrap: wrap; gap: 8rpx; margin: 16rpx 0; }
  .popup-img { width: 160rpx; height: 160rpx; border-radius: 8rpx; }
  .btn-close { width: 100%; height: 72rpx; background: #07c160; color: #fff; border-radius: 8rpx; font-size: 28rpx; line-height: 72rpx; text-align: center; border: none; margin-top: 20rpx; }
</style>
