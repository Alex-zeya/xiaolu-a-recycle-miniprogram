<template>
  <view class="eco-page page">
    <view v-if="list.length" class="address-list">
      <view v-for="item in list" :key="item.addressId" class="address-card" @click="choose(item)">
        <image class="pin" src="/static/images/eco/pin.png" mode="aspectFit" />
        <view class="address-main">
          <text class="contact">{{ item.contactName }} {{ item.contactPhone }}</text>
          <text class="detail">{{ fullAddress(item) }}</text>
        </view>
        <view class="edit" @click.stop="editAddress(item)"><image class="pen" src="/static/images/eco/edit.png" /></view>
      </view>
    </view>
    <view v-else class="empty"><image class="eco-empty-art address-empty" src="/static/images/eco/snow-finder.png" mode="aspectFit" />还没有取件地址</view>
    <view class="bottom-safe">
      <button class="eco-primary add-btn" @click="addAddress">新增取件地址</button>
    </view>
  </view>
</template>

<script setup>
  /* global uni */
  import { ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const list = ref([]);
  const selectMode = ref(false);

  onLoad((options) => {
    selectMode.value = options.select === '1';
  });

  onShow(load);

  function token() {
    return uni.getStorageSync('customer_token');
  }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/customer/login' });
      return;
    }
    const res = await customerApi.addressList({ token: token() });
    list.value = res.data || [];
  }

  function fullAddress(item) {
    return `${item.province || ''}${item.city || ''}${item.district || ''}${item.address || ''}`;
  }

  function choose(item) {
    if (!selectMode.value) return;
    uni.setStorageSync('door_selected_address', JSON.stringify(item));
    uni.navigateBack();
  }

  function addAddress() {
    uni.navigateTo({ url: `/pages/customer/address-form?select=${selectMode.value ? 1 : 0}` });
  }

  function editAddress(item) {
    uni.navigateTo({ url: `/pages/customer/address-form?select=${selectMode.value ? 1 : 0}&addressId=${item.addressId}` });
  }
</script>

<style scoped>
  .page { background: var(--eco-canvas); padding: 20rpx var(--eco-gutter) calc(174rpx + env(safe-area-inset-bottom)); box-sizing: border-box; }
  .address-list { display: flex; flex-direction: column; gap: 20rpx; }
  .address-card { background: #fff; border-radius: 28rpx; padding: 38rpx 26rpx; display: flex; align-items: center; justify-content: space-between; }
  .pin { width: 48rpx; height: 48rpx; margin-right: 20rpx; flex-shrink: 0; }
  .address-main { flex: 1; min-width: 0; padding-right: 24rpx; }
  .contact { display: block; color: var(--eco-ink); font-size: 30rpx; font-weight: 600; }
  .detail { display: block; margin-top: 12rpx; color: var(--eco-body); font-size: 26rpx; line-height: 1.5; }
  .edit { flex-shrink: 0; width: 88rpx; height: 88rpx; line-height: 88rpx; text-align: center; border-radius: 50%; color: var(--eco-accent); background: var(--eco-tint); font-size: 34rpx; }
  .address-empty { width: 260rpx; height: 260rpx; }
  .empty { text-align: center; color: var(--eco-muted); margin-top: 134rpx; font-size: 28rpx; }
  .bottom-safe { position: fixed; left: 0; right: 0; bottom: 0; padding: 20rpx 28rpx calc(32rpx + env(safe-area-inset-bottom)); background: rgba(244, 247, 246, .96); }
  .add-btn { background: var(--eco-accent); color: #fff; border-radius: 44rpx; }
  .pen { width: 36rpx; height: 36rpx; vertical-align: middle; }
</style>
