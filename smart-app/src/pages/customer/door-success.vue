<template>
  <view class="eco-page success">
    <view class="message">
      <view class="celebrate">
        <view class="halo" />
        <view class="spark large" />
        <view class="spark small" />
        <image class="pickup" src="/static/images/eco/snow-pickup.png" mode="aspectFit" />
        <view class="confirmed" />
      </view>
      <text class="title">预约成功</text>
      <text class="desc">骑手将联系你确认取件时间</text>
      <button class="eco-primary" @click="goOrders">查看订单</button>
      <view v-if="qrUrl" class="support">
        <image class="qr" :src="qrUrl" mode="aspectFit" show-menu-by-longpress />
        <text class="desc">长按添加客服，获取环保动态</text>
      </view>
    </view>
  </view>
</template>

<script setup>
  /* global uni */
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

<style scoped>
  .success { padding: 64rpx 44rpx calc(48rpx + env(safe-area-inset-bottom)); background: linear-gradient(#def8ed,#f3fbff 490rpx,#fff 860rpx); text-align: center; }
  .celebrate { width: 462rpx; height: 390rpx; margin: auto; position: relative; }
  .halo { position: absolute; top: 12rpx; left: 51rpx; width: 360rpx; height: 360rpx; background: linear-gradient(150deg,#fff0a9,#ffdd75); border-radius: 50%; }
  .celebrate::after { content: ''; position: absolute; bottom: -6rpx; left: 40rpx; width: 382rpx; height: 38rpx; background: radial-gradient(ellipse,rgba(11,92,134,.17),rgba(11,92,134,0) 70%); }
  .pickup { position: relative; z-index: 1; width: 392rpx; height: 392rpx; }
  .confirmed { position: absolute; z-index: 2; bottom: 4rpx; right: 26rpx; width: 78rpx; height: 78rpx; border-radius: 50%; background: var(--eco-accent); border: 8rpx solid #f2fcfa; }
  .confirmed::after { content: ''; display: block; margin: 14rpx auto; width: 20rpx; height: 36rpx; transform: rotate(45deg); border: solid white; border-width: 0 8rpx 8rpx 0; }
  .spark { position: absolute; width: 14rpx; height: 42rpx; border-radius: 100%; background: #ffbd38; }
  .spark::after { content: ''; display: block; width: 100%; height: 100%; border-radius: 100%; transform: rotate(90deg); background: inherit; }
  .large { right: 16rpx; top: 92rpx; transform: rotate(12deg); }
  .small { left: 34rpx; top: 52rpx; transform: scale(.68) rotate(-10deg); }
  .title { display: block; font-size: 52rpx; font-weight: 700; margin-top: 38rpx; }
  .desc { display: block; color: var(--eco-muted); font-size: 28rpx; margin-top: 16rpx; }
  .eco-primary { margin: 60rpx 70rpx; }
  .support { border-top: 1px dashed #c2d6ce; padding-top: 40rpx; }
  .qr { width: 256rpx; height: 256rpx; }
</style>
