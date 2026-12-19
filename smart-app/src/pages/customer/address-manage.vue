<template>
  <view class="page">
    <view v-if="list.length" class="address-list">
      <view v-for="item in list" :key="item.addressId" class="address-card" @click="choose(item)">
        <view class="address-main">
          <text class="contact">{{ item.contactName }} {{ item.contactPhone }}</text>
          <text class="detail">{{ fullAddress(item) }}</text>
        </view>
        <view class="edit" @click.stop="editAddress(item)">✎</view>
      </view>
    </view>
    <view v-else class="empty">暂无地址</view>
    <view class="bottom-safe">
      <button class="add-btn" @click="addAddress">新增收货地址</button>
    </view>
  </view>
</template>

<script setup>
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

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 150rpx; box-sizing: border-box; }
  .address-list { display: flex; flex-direction: column; gap: 20rpx; }
  .address-card { background: #fff; border-radius: 22rpx; padding: 28rpx; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 10rpx 28rpx rgba(112, 86, 22, .07); }
  .address-main { flex: 1; padding-right: 24rpx; }
  .contact { display: block; color: #1f1f1f; font-size: 30rpx; font-weight: 800; }
  .detail { display: block; margin-top: 12rpx; color: #6f6655; font-size: 26rpx; line-height: 1.5; }
  .edit { width: 68rpx; height: 68rpx; line-height: 68rpx; text-align: center; border-radius: 50%; color: #9b6a00; background: #fff1bf; font-size: 34rpx; }
  .empty { text-align: center; color: #a59a83; margin-top: 220rpx; font-size: 28rpx; }
  .bottom-safe { position: fixed; left: 0; right: 0; bottom: 0; padding: 20rpx 28rpx calc(32rpx + env(safe-area-inset-bottom)); background: rgba(246, 243, 234, .96); }
  .add-btn { background: #f2ae1c; color: #fff; border-radius: 44rpx; }
</style>
