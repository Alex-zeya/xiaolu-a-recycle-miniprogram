<template>
  <view class="page">
    <view class="success">✓</view>
    <text class="title">预约已完成</text>
    <text class="desc">骑手会尽快联系您上门取件</text>
    <image v-if="qrUrl" class="qr" :src="qrUrl" mode="aspectFill" show-menu-by-longpress />
    <view v-else class="qr empty">企业微信二维码</view>
    <text class="desc">长按添加客服，获取环保动态</text>
    <button @click="goOrders">查看订单</button>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const qrUrl = ref('');

  onShow(async () => {
    const token = uni.getStorageSync('customer_token');
    if (!token) return;
    const result = await customerApi.settings({ token });
    qrUrl.value = result.data?.doorSuccessQrUrl || '';
  });

  function goOrders() {
    uni.setStorageSync('customer_order_tab', 1);
    uni.switchTab({ url: '/pages/customer/orders' });
  }
</script>

<style>
  .page { min-height: 100vh; background: #fff; padding: 60rpx 40rpx; text-align: center; }
  .success { width: 120rpx; height: 120rpx; line-height: 120rpx; border-radius: 50%; background: #f4b400; color: #fff; font-size: 72rpx; margin: 80rpx auto 30rpx; }
  .title { display: block; font-size: 40rpx; font-weight: bold; color: #222; }
  .desc { display: block; color: #777; font-size: 28rpx; margin-top: 18rpx; }
  .qr { width: 260rpx; height: 260rpx; background: #f6f3ea; margin: 60rpx auto 20rpx; color: #999; }
  .qr.empty { line-height: 260rpx; }
  button { margin-top: 60rpx; background: #f4b400; color: #fff; border-radius: 44rpx; }
</style>
