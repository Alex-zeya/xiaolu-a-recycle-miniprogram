<template>
  <view class="container">
    <view class="tab-row">
      <view class="tab-item" :class="{ active: activeTab === 'device' }" @click="switchTab('device')">回收机</view>
      <view class="tab-item" :class="{ active: activeTab === 'dropoff' }" @click="switchTab('dropoff')">交投点</view>
    </view>
    <view class="device-list" v-if="devices.length > 0">
        <view class="device-item" v-for="d in devices" :key="(d.siteType || 'DEVICE') + '-' + d.deviceId">
          <view class="device-icon">
          <text class="icon-text">{{ (d.siteTypeName || '机').slice(0, 1) }}</text>
        </view>
        <view class="device-info">
          <text class="device-name">{{ displayDeviceName(d) }}</text>
          <text class="device-address">{{ d.address || '地址待更新' }}</text>
        </view>
        <view class="device-status">
          <text class="distance">{{ formatDistance(d.distanceMeters) }}</text>
          <button class="detail-btn" @click="goDetail(d)">详情</button>
        </view>
      </view>
    </view>

    <view class="empty" v-else>
      <text>暂无{{ activeTab === 'device' ? '回收机' : '交投点' }}</text>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const devices = ref([]);
  const longitude = ref(null);
  const latitude = ref(null);
  const activeTab = ref('device');

  onLoad((options) => {
    longitude.value = options.longitude || null;
    latitude.value = options.latitude || null;
  });

  onShow(() => {
    loadDevices();
  });

  async function loadDevices() {
    try {
      if (!longitude.value || !latitude.value) {
        await ensureLocation();
      }
      if (!longitude.value || !latitude.value) { uni.showToast({ icon: 'none', title: '请开启位置权限' }); return; }
      const res = await customerApi.nearbyDevices({ longitude: longitude.value, latitude: latitude.value, siteType: activeTab.value === 'device' ? 'DEVICE' : 'DROP_OFF_POINT' });
      devices.value = res.data || [];
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载失败' });
    }
  }

  function switchTab(tab) { if (activeTab.value === tab) return; activeTab.value = tab; loadDevices(); }

  function displayDeviceName(item) {
    return item?.deviceName || item?.communityName || item?.siteCode || item?.deviceCode || '回收机';
  }

  function ensureLocation() {
    return new Promise((resolve) => {
      // #ifdef MP-WEIXIN
      wx.getLocation({
        type: 'gcj02',
        success: (res) => { longitude.value = res.longitude; latitude.value = res.latitude; resolve(); },
        fail: () => {
          if (import.meta.env.DEV) {
            longitude.value = 113.93;
            latitude.value = 22.54;
          }
          resolve();
        }
      });
      // #endif
      // #ifndef MP-WEIXIN
      uni.getLocation({
        type: 'gcj02',
        success: (res) => { longitude.value = res.longitude; latitude.value = res.latitude; resolve(); },
        fail: () => {
          // #ifdef H5
          longitude.value = 113.93;
          latitude.value = 22.54;
          uni.showToast({ icon: 'none', title: '定位失败，已使用默认位置' });
          // #endif
          resolve();
        }
      });
      // #endif
    });
  }
  function goDetail(d) { uni.navigateTo({ url: `/pages/customer/device-detail?deviceId=${d.deviceId}&siteType=${d.siteType || 'DEVICE'}&longitude=${longitude.value}&latitude=${latitude.value}` }); }
  function formatDistance(meters) { if (!meters || meters >= 99999999) return '距离未知'; return meters >= 1000 ? (meters / 1000).toFixed(1) + 'km' : Math.round(meters) + 'm'; }
</script>

<style>
  .container { min-height: 100vh; background: #f5f5f5; }
  .tab-row { display: flex; margin: 20rpx 20rpx 12rpx; padding: 8rpx; border-radius: 24rpx; background: rgba(255,255,255,.96); box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab-item { flex: 1; text-align: center; padding: 20rpx 0; border-radius: 18rpx; font-size: 26rpx; font-weight: 800; color: #738074; }
  .tab-item.active { color: #fff; font-weight: 900; background: #3a9a62; box-shadow: 0 8rpx 18rpx rgba(58, 154, 98, .18); }
  .device-item { background: linear-gradient(180deg, #ffffff 0%, #fbfdfb 100%); margin: 12rpx 20rpx; border-radius: 24rpx; padding: 26rpx; display: flex; align-items: center; border: 2rpx solid rgba(24, 200, 121, .10); box-shadow: 0 16rpx 36rpx rgba(38, 92, 62, .16); }
  .device-icon { width: 80rpx; height: 80rpx; background: #07c160; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 20rpx; }
  .icon-text { font-size: 36rpx; color: #fff; }
  .device-info { flex: 1; display: flex; flex-direction: column; }
  .device-name { font-size: 28rpx; color: #333; font-weight: 500; }
  .site-tag { display: inline-block; margin-right: 10rpx; padding: 2rpx 10rpx; border-radius: 14rpx; background: #e4f1e8; color: #07c160; font-size: 20rpx; vertical-align: middle; }
  .device-address { font-size: 24rpx; color: #999; margin-top: 6rpx; }
  .device-status { display: flex; flex-direction: column; align-items: flex-end; }
  .status-dot { width: 14rpx; height: 14rpx; border-radius: 50%; margin-right: 8rpx; }
  .status-dot.online { background: #07c160; }
  .status-dot.offline { background: #ccc; }
  .status-text { font-size: 24rpx; color: #999; }
  .distance { font-size: 24rpx; color: #07c160; margin-bottom: 10rpx; }
  .detail-btn { margin: 0; padding: 0 18rpx; height: 48rpx; line-height: 48rpx; font-size: 24rpx; color: #fff; background: #07c160; border-radius: 24rpx; }
  .empty { display: flex; justify-content: center; align-items: center; height: 400rpx; color: #999; font-size: 30rpx; }
</style>
