<template>
  <view class="page">
    <uni-nav-bar title="我的回收机" :border="false" :status-bar="true" left-icon="back" right-text="参考价格" @click-left="goBack" @click-right="openPrices" />

    <view class="tabs">
      <view class="tab" :class="{ active: currentTab === 'all' }" @click="switchTab('all')">全部</view>
      <view class="tab" :class="{ active: currentTab === 'full' }" @click="switchTab('full')">箱满</view>
      <view class="tab" :class="{ active: currentTab === 'eighty' }" @click="switchTab('eighty')">80%箱满</view>
      <view class="tab filter" :class="{ active: filterMode !== 'all' }" @click="openFilter">筛选</view>
    </view>

    <view class="device-list" v-if="filteredDevices.length > 0">
      <view class="device-card" v-for="d in filteredDevices" :key="d.deviceId || d.deviceCode">
        <view class="card-header">
          <view>
            <text class="code">{{ deviceTitle(d) || d.deviceCode || '-' }}</text>
          </view>
          <text class="status" :class="d.onlineFlag ? 'online' : 'offline'">{{ d.onlineFlag ? '在线' : '离线' }}</text>
        </view>

        <view class="address-row">
          <text class="pin">#</text>
          <text class="address">{{ d.address || '暂无地址' }}</text>
        </view>

        <view class="details">
          <view v-for="detail in deviceDetails(d)" :key="detailKey(detail)" class="detail-row">
            <view class="detail-name-wrap">
              <text class="detail-name">{{ detail.typeName || detail.name || '-' }}</text>
              <text v-if="isFull(detail)" class="full-tag">满</text>
              <text v-else-if="isEightyFull(detail)" class="eighty-tag">80%</text>
            </view>
            <text class="detail-weight">{{ formatQuantity(detail) }}</text>
            <text class="detail-price">¥{{ formatMoney(detail.amount || detail.price) }}</text>
          </view>
        </view>

        <view class="footer">
          <text class="run-time">运行时间：{{ formatRunTime(d.runTime) }}</text>
          <text class="total">共计：¥{{ formatMoney(d.totalAmount || d.total) }}</text>
        </view>
      </view>
    </view>

    <view class="empty" v-else>
      <text>暂无符合条件的回收机</text>
    </view>

    <uni-popup ref="pricePopup" type="bottom">
      <view class="popup">
        <view class="popup-title">参考价格</view>
        <view v-for="price in prices" :key="price.typeCode" class="price-row">
          <text>{{ price.typeName }}</text>
          <text>¥{{ formatMoney(price.price) }}/{{ formatUnit(price.unit) }}</text>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const devices = ref([]);
  const prices = ref([]);
  const pricePopup = ref(null);
  const currentTab = ref('all');
  const filterMode = ref('all');

  const filteredDevices = computed(() => {
    return devices.value.filter((device) => {
      if (currentTab.value === 'full' && !device.fullFlag) return false;
      if (currentTab.value === 'eighty' && !device.eightyFullFlag) return false;
      if (filterMode.value === 'online' && !device.onlineFlag) return false;
      if (filterMode.value === 'offline' && device.onlineFlag) return false;
      return true;
    });
  });

  function getToken() { return uni.getStorageSync('worker_token'); }

  function formatMoney(value) {
    const number = Number(String(value ?? 0).replace('¥', ''));
    return Number.isFinite(number) ? number.toFixed(2) : '0.00';
  }

  function formatUnit(unit) {
    if (unit === '个数') return '个';
    return unit || '公斤';
  }

  function formatQuantity(detail) {
    const unit = formatUnit(detail.unit);
    const value = detail.weight ?? detail.count ?? 0;
    if (unit === '个') return `${Math.trunc(Number(value || 0))}个`;
    return `${(Math.floor(Number(value || 0) * 100) / 100).toFixed(2)}公斤`;
  }

  function formatRunTime(value) {
    return value ? String(value).replace(' - ', '-') : '--:--';
  }

  function deviceTitle(item) {
    const name = item?.deviceName || '';
    const siteCode = item?.siteCode || '';
    if (name && siteCode && siteCode !== name) return name + ' ' + siteCode;
    return name || siteCode;
  }

  function deviceDetails(device) {
    return device.details || device.items || [];
  }

  function detailKey(detail) {
    return `${detail.typeCode ?? detail.typeName}-${detail.typeName ?? detail.name}`;
  }

  function isFull(detail) {
    return detail.fullFlag || Number(detail.loadRate || 0) >= 1;
  }

  function isEightyFull(detail) {
    return Number(detail.loadRate || 0) >= 0.8;
  }

  async function loadDevices() {
    const token = getToken();
    if (!token) { uni.redirectTo({ url: '/pages/worker/login' }); return; }
    try {
      const res = await workerApi.myDevices({ token });
      devices.value = res.data || [];
    } catch (e) {
      if (e.data?.code === 30007) { uni.redirectTo({ url: '/pages/worker/login' }); }
    }
  }

  function switchTab(tab) {
    currentTab.value = tab;
  }

  function openFilter() {
    uni.showActionSheet({
      itemList: ['全部设备', '仅在线', '仅离线'],
      success: ({ tapIndex }) => {
        filterMode.value = ['all', 'online', 'offline'][tapIndex] || 'all';
      },
    });
  }

  async function openPrices() {
    const res = await workerApi.referencePrices({ token: getToken() });
    prices.value = res.data || [];
    pricePopup.value?.open();
  }

  function goBack() { uni.navigateBack(); }

  onShow(loadDevices);
</script>

<style>
  .page { min-height: 100vh; background: linear-gradient(180deg, #eefaf2 0%, #f7f0df 45%, #f7f7f7 100%); padding: 0 24rpx 40rpx; box-sizing: border-box; }
  .tabs { position: sticky; top: 0; z-index: 2; display: flex; gap: 10rpx; margin-top: 18rpx; padding: 10rpx; background: rgba(255, 255, 255, .92); border-radius: 28rpx; box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab { flex: 1; min-width: 0; height: 66rpx; line-height: 66rpx; text-align: center; border-radius: 22rpx; color: #718077; font-size: 25rpx; font-weight: 800; }
  .tab.active { background: linear-gradient(135deg, #1f2c24, #4d673d); color: #fff; }
  .tab.filter.active { background: #e8f8ef; color: #16864c; }
  .device-list { margin-top: 22rpx; }
  .device-card { overflow: hidden; background: #fff; border-radius: 28rpx; padding: 26rpx; margin-bottom: 22rpx; box-shadow: 0 14rpx 34rpx rgba(74, 90, 68, .08); }
  .card-header, .footer, .detail-row, .address-row { display: flex; align-items: center; }
  .card-header, .footer, .detail-row { justify-content: space-between; }
  .code { display: block; color: #1f2c24; font-size: 34rpx; font-weight: 900; }
  .status { flex-shrink: 0; padding: 7rpx 18rpx; border-radius: 999rpx; font-size: 22rpx; font-weight: 800; }
  .online { background: #e8f8ef; color: #16864c; }
  .offline { background: #f2f2f2; color: #8b8b8b; }
  .address-row { align-items: flex-start; gap: 10rpx; margin-top: 18rpx; }
  .pin { flex-shrink: 0; width: 34rpx; height: 34rpx; line-height: 34rpx; text-align: center; border-radius: 12rpx; background: #f0f7ed; color: #4d673d; font-size: 22rpx; font-weight: 900; }
  .address { flex: 1; color: #5d685f; font-size: 26rpx; line-height: 38rpx; }
  .details { margin-top: 22rpx; padding: 12rpx 0; border-top: 2rpx dashed #e4eee5; border-bottom: 2rpx dashed #e4eee5; }
  .detail-row { min-height: 58rpx; color: #445047; font-size: 25rpx; }
  .detail-name-wrap { flex: 1.2; min-width: 0; display: flex; align-items: center; gap: 8rpx; }
  .detail-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .detail-weight { flex: .9; text-align: right; color: #6f7a72; }
  .detail-price { flex: .8; text-align: right; color: #b07000; font-weight: 900; }
  .full-tag, .eighty-tag { flex-shrink: 0; height: 30rpx; line-height: 30rpx; padding: 0 8rpx; border-radius: 8rpx; color: #fff; font-size: 18rpx; font-weight: 900; }
  .full-tag { background: #e34d3d; }
  .eighty-tag { background: #e6a23c; }
  .footer { margin-top: 20rpx; gap: 16rpx; }
  .run-time { color: #7b867d; font-size: 24rpx; }
  .total { flex-shrink: 0; color: #1f2c24; font-size: 28rpx; font-weight: 900; }
  .empty { text-align: center; color: #8b998f; margin-top: 180rpx; font-size: 28rpx; }
  .popup { background: #fff; border-radius: 28rpx 28rpx 0 0; padding: 34rpx; max-height: 70vh; overflow: auto; }
  .popup-title { display: block; color: #29251d; font-size: 32rpx; font-weight: 800; margin-bottom: 20rpx; }
  .price-row { display: flex; justify-content: space-between; padding: 20rpx 0; border-bottom: 2rpx solid #f3ead6; color: #50483b; font-size: 26rpx; }
</style>
