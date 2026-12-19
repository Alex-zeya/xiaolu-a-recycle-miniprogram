<template>
  <view class="page">
    <uni-nav-bar title="立即取货" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="device-info" v-if="device">
      <text class="code">{{ deviceLabel(device) }}</text>
      <text class="addr">{{ device.address }}</text>
    </view>
    <view class="section">
      <text class="section-title">确认取货</text>
      <text class="desc">确认取走该回收机所有箱体内的物料？</text>
    </view>
    <view class="actions">
      <button class="btn-primary" :disabled="loading" @click="startPickup">{{ loading ? '处理中...' : '开始取货' }}</button>
      <button class="btn-default" @click="goBack">取消</button>
    </view>

    <uni-popup ref="resultPopup" type="center">
      <view class="popup-content" v-if="orderResult">
        <text class="popup-title">取货订单已创建</text>
        <text class="popup-order-no">订单号：{{ orderResult.orderNo }}</text>
        <view class="popup-details">
          <view class="popup-detail" v-for="(d, i) in orderResult.details" :key="i">
            <text>{{ d.typeName }}：{{ formatQuantity(d) }} × {{ formatMoney(d.unitPrice) }} = ￥{{ formatMoney(d.amount) }}</text>
          </view>
        </view>
        <text class="popup-total">合计：￥{{ formatMoney(orderResult.totalAmount) }}</text>
        <button class="btn-primary" @click="confirmOrder">确认完成取货</button>
        <button class="btn-default" @click="closePopup">稍后处理</button>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
  import { ref, onMounted } from 'vue';
  import { workerApi } from './worker-api';

  const device = ref(null);
  const loading = ref(false);
  const orderResult = ref(null);
  const resultPopup = ref(null);

  function getToken() { return uni.getStorageSync('worker_token'); }

  function formatMoney(value) { return Number(value || 0).toFixed(2); }

  function formatQuantity(detail) {
    const value = detail.weight ?? detail.count ?? 0;
    const number = Number(value || 0);
    if (detail.typeCode === 0 || detail.unit === '个' || detail.units === '个') return Math.trunc(number).toString();
    return (Math.floor(number * 100) / 100).toFixed(2);
  }

  onMounted(() => {
    const str = uni.getStorageSync('pickup_device');
    if (str) device.value = JSON.parse(str);
  });

  async function startPickup() {
    const token = getToken();
    if (!token || !device.value) return;
    loading.value = true;
    try {
      const res = await workerApi.startPickup({ token, deviceCode: device.value.deviceCode });
      orderResult.value = res.data;
      resultPopup.value?.open();
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '操作失败' });
    } finally {
      loading.value = false;
    }
  }

  async function confirmOrder() {
    const token = getToken();
    if (!token || !orderResult.value) return;
    try {
      await workerApi.confirmPickup({ token, orderId: orderResult.value.orderId });
      uni.showToast({ title: '取货完成' });
      closePopup();
      setTimeout(() => uni.navigateBack(), 1000);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '确认失败' });
    }
  }

  function deviceLabel(item) {
    const name = item?.deviceName || item?.siteCode || item?.deviceCode || '';
    const siteCode = item?.siteCode;
    return name && siteCode && siteCode !== name ? name + ' ' + siteCode : name;
  }

  function closePopup() { resultPopup.value?.close(); }
  function goBack() { uni.navigateBack(); }
</script>

<style>
  .page { min-height: 100vh; background: #f5f5f5; }
  .device-info { background: #fff; padding: 30rpx; margin: 20rpx; border-radius: 16rpx; }
  .code { font-size: 36rpx; font-weight: bold; color: #333; display: block; }
  .addr { font-size: 26rpx; color: #666; margin-top: 12rpx; display: block; }
  .section { margin: 20rpx; background: #fff; padding: 30rpx; border-radius: 16rpx; }
  .section-title { font-size: 30rpx; font-weight: bold; color: #333; display: block; margin-bottom: 16rpx; }
  .desc { font-size: 26rpx; color: #666; }
  .actions { margin: 40rpx 20rpx; }
  .btn-primary { width: 100%; height: 88rpx; background: #07c160; color: #fff; border-radius: 8rpx; font-size: 32rpx; line-height: 88rpx; text-align: center; border: none; margin-bottom: 20rpx; }
  .btn-primary[disabled] { opacity: 0.6; }
  .btn-default { width: 100%; height: 88rpx; background: #fff; color: #333; border-radius: 8rpx; font-size: 32rpx; line-height: 88rpx; text-align: center; border: 2rpx solid #ddd; }
  .popup-content { background: #fff; border-radius: 16rpx; padding: 40rpx; width: 600rpx; }
  .popup-title { font-size: 36rpx; font-weight: bold; display: block; text-align: center; margin-bottom: 20rpx; }
  .popup-order-no { font-size: 24rpx; color: #999; display: block; text-align: center; margin-bottom: 20rpx; }
  .popup-details { margin-bottom: 20rpx; }
  .popup-detail { font-size: 26rpx; color: #666; padding: 8rpx 0; }
  .popup-total { font-size: 30rpx; font-weight: bold; color: #f60; display: block; text-align: center; margin-bottom: 30rpx; }
</style>
