<template>
  <view class="container">
    <view v-if="isLoading" class="page-loading">
      <view class="loading-logo">{{ homeTitle }}</view>
      <view class="loading-spinner"></view>
      <text class="loading-text">正在加载，请稍候…</text>
    </view>
    <view class="head-top">
      <view class="head-glow head-glow-a"></view>
      <view class="head-glow head-glow-b"></view>
      <view class="nav-title">
        <view>
          <text class="brand-title">{{ homeTitle }}</text>
          <text class="eyebrow">RECYCLE SERVICE</text>
        </view>
      </view>

      <view class="banner">
        <swiper :indicator-dots="true" indicator-color="rgba(255,255,255,.68)" indicator-active-color="#18c879" :autoplay="true" :interval="3000" :duration="500" circular>
        <swiper-item v-for="(b, i) in banners" :key="i">
          <image class="banner-img" :src="b.imageUrl" mode="scaleToFill" />
        </swiper-item>
      </swiper>
      </view>

      <view class="action-row">
        <view class="action-item scan" @click="scanDeliver">
          <view class="action-icon action-icon-scan">
            <view class="scan-corner scan-corner-a"></view>
            <view class="scan-corner scan-corner-b"></view>
            <view class="scan-corner scan-corner-c"></view>
            <view class="scan-corner scan-corner-d"></view>
            <view class="scan-dot dot-a"></view>
            <view class="scan-dot dot-b"></view>
            <view class="scan-dot dot-c"></view>
            <view class="scan-line"></view>
          </view>
          <text class="action-text">扫码投递</text>
          <text class="action-desc">回收机扫码开箱</text>
        </view>
        <view class="action-item door" @click="doorPickup">
          <view class="action-icon action-icon-door">
            <view class="door-van">
              <view class="van-cabin"></view>
              <view class="van-box"></view>
              <view class="van-wheel wheel-a"></view>
              <view class="van-wheel wheel-b"></view>
            </view>
            <view class="door-pin"></view>
          </view>
          <text class="action-text">上门回收</text>
          <text class="action-desc">纸、塑、金、纺织类预约上门</text>
        </view>
      </view>
    </view>

    <view class="env-gold-card" @click="goEnvGold">
      <view class="gold-orbit"></view>
      <view class="gold-header">
        <text class="gold-label">我的环保成就</text>
        <text class="gold-arrow">查看 ></text>
      </view>
        <text class="gold-amount">{{ isLoggedIn ? '¥' + packetAmount : '--' }}</text>
        <view class="gold-stats"><text>参与 {{ isLoggedIn ? orderCount : '--' }} 次</text><text>累计 ¥{{ isLoggedIn ? totalIncome : '--' }}</text><text>可提现 ¥{{ isLoggedIn ? balance : '--' }}</text></view>
    </view>

    <view class="nearby-section">
      <view class="section-header">
        <view>
          <text class="section-kicker">NEARBY</text>
          <text class="section-title">附近回收点</text>
        </view>
        <text class="section-more" @click="goNearbyDevices">查看更多 ></text>
      </view>
      <text v-if="locationDisplay && locationReady" class="loc-line">当前定位：{{ locationDesc || ("经度 " + longitude + " 纬度 " + latitude) }}{{ accText }}{{ locationTimeText ? " " + locationTimeText : "" }}{{ usingLastGood ? "（沿用上一定位）" : "" }}</text>
      <view class="tab-row">
        <view class="tab-item" :class="{ active: nearbyTab === 'device' }" @click="nearbyTab = 'device'">回收机</view>
        <view class="tab-item" :class="{ active: nearbyTab === 'dropoff' }" @click="nearbyTab = 'dropoff'">交投点</view>
      </view>
      <view v-if="locationState === 'locating'" class="location-tip">正在获取定位，请稍候…</view>
      <view v-else-if="locationState === 'denied'" class="location-tip" @click="retryLocation">请开启位置权限查看周边回收点，点击重试</view>
      <view class="device-list" v-else>
        <view class="device-item" v-for="d in currentNearbyList" :key="(d.siteType || 'DEVICE') + '-' + d.deviceId" @click="showDeviceDetail(d)">
          <view class="device-dot"></view>
          <view class="device-info">
            <text class="device-name">{{ displayDeviceName(d) }}</text>
            <text class="device-address">{{ d.address || '地址待更新' }}</text>
            <view v-if="d.siteType !== 'DROP_OFF_POINT' && (d.boxes || []).length" class="box-status-list">
              <view class="box-status-item" v-for="b in d.boxes" :key="b.boxType" :class="boxStatusClass(b)">
                <text class="box-type-name">{{ b.boxTypeName || '品类' }}</text>
              </view>
            </view>
          </view>
          <view class="device-right">
            <text class="device-distance">{{ formatDistance(d.distanceMeters) }}</text>
            <text class="device-detail">详情 ></text>
          </view>
        </view>
        <view v-if="currentNearbyList.length === 0" class="empty-tip">暂无{{ nearbyTab === 'device' ? '回收机' : '交投点' }}</view>
      </view>
    </view>

    <view v-if="servicePhone" class="service-phone" @click="callService">
      <view class="service-phone-left">
        <text class="service-phone-icon">☎</text>
        <view>
          <text class="service-phone-title">客服热线</text>
          <text class="service-phone-desc">投递和环保金问题可咨询</text>
        </view>
      </view>
      <view class="service-phone-right">
        <text class="service-phone-number">{{ servicePhone }}</text>
        <text class="service-phone-arrow">></text>
      </view>
    </view>

  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const banners = ref([]);
  const packetAmount = ref('0.00');
  const balance = ref('0.00');
  const orderCount = ref(0);
  const totalIncome = ref('0.00');
  const nearbyDevices = ref([]);
  const nearbyDropOffs = ref([]);
  const nearbyTab = ref('device');
  const servicePhone = ref('');
  const brand = ref(getCachedBrandConfig());
  const isLoggedIn = ref(false);
  const token = ref('');
  const locationState = ref('locating');
  const locationReady = computed(() => locationState.value === 'ready');
  const isLoading = ref(true);
  const loadDone = ref(false);
  let loadingTimer = null;
  function finishLoading() {
    if (loadDone.value) return;
    loadDone.value = true;
    isLoading.value = false;
    if (loadingTimer) { clearTimeout(loadingTimer); loadingTimer = null; }
  }
  const locationTime = ref(null);
  const locationDesc = ref("");
  const locationDisplay = ref(false);
  const locationAccuracy = ref(null);
  const usingLastGood = ref(false);
  const locationTimeText = computed(() => (locationTime.value ? locationTime.value.toTimeString().slice(0, 8) : ""));
  const accText = computed(() => (locationAccuracy.value != null ? "（±" + locationAccuracy.value + "米）" : ""));
  const longitude = ref(null);
  const latitude = ref(null);
  const homeTitle = computed(() => brand.value.customerHomeTitle || brand.value.brandName || '回收服务');
  const currentNearbyList = computed(() => (nearbyTab.value === 'device' ? nearbyDevices.value : nearbyDropOffs.value));

  onShow(() => {
    const workerToken = uni.getStorageSync('worker_token');
    const customerToken = uni.getStorageSync('customer_token');
    if (workerToken && !customerToken) {
      uni.reLaunch({ url: workerHomeUrl() });
      return;
    }
    token.value = uni.getStorageSync('customer_token') || '';
    isLoggedIn.value = !!token.value;
    if (!loadDone.value) {
      loadingTimer = setTimeout(finishLoading, 4000);
    }
    const lastGood = readLastGood();
    const seeded = !!lastGood && (Date.now() - lastGood.ts) <= LOC_LAST_GOOD_MAX_AGE_MS;
    if (seeded) {
      longitude.value = lastGood.lng;
      latitude.value = lastGood.lat;
      locationAccuracy.value = Number.isFinite(lastGood.accuracy) ? Math.round(lastGood.accuracy) : null;
      usingLastGood.value = true;
      locationTime.value = new Date();
      locationState.value = 'ready';
      loadHomepage();
    } else {
      usingLastGood.value = false;
      locationTime.value = null;
      locationState.value = 'locating';
    }
    const seedLng = longitude.value;
    const seedLat = latitude.value;
    ensureLocation(() => {
      if (locationState.value !== 'ready') return;
      const moved = !seeded || Math.abs(longitude.value - seedLng) > 1e-6 || Math.abs(latitude.value - seedLat) > 1e-6;
      if (moved) loadHomepage();
    });
    loadBanners();
    loadBrandConfig();
  });

  async function loadBrandConfig() {
    brand.value = await refreshBrandConfig();
  }

  function workerHomeUrl() {
    try {
      const workerInfo = JSON.parse(uni.getStorageSync('worker_info') || '{}');
      return workerInfo.maintenancePermission ? '/pages/worker/maintenance-home' : '/pages/worker/mine';
    } catch (e) {
      return '/pages/worker/mine';
    }
  }

  async function loadHomepage() {
    try {
      const res = await customerApi.homepage({ token: token.value, longitude: longitude.value, latitude: latitude.value });
      packetAmount.value = res.data.packetAmount || '0.00';
      balance.value = res.data.balance || '0.00';
      locationDesc.value = res.data.locationDesc || "";
      locationDisplay.value = res.data.locationDisplay === true;
      orderCount.value = res.data.orderCount || 0;
      totalIncome.value = res.data.totalIncome || '0.00';
      nearbyDevices.value = res.data.nearbyDevices || [];
      nearbyDropOffs.value = res.data.nearbyDropOffs || [];
      servicePhone.value = res.data.servicePhone || servicePhone.value;
    } catch (e) {
      console.error('load homepage error', e);
    } finally {
      finishLoading();
    }
  }

  async function loadBanners() {
    try {
      const res = await customerApi.banners();
      banners.value = res.data || [];
    } catch (e) {
      console.error('load banners error', e);
    }
  }

  function parseDeviceCode(scanResult) {
    const value = String(scanResult || '').trim();
    if (!value) return '';
    const matched = value.match(/[?&](deviceCode|deviceId)=([^&#]+)/);
    if (!matched) return value;
    try {
      return decodeURIComponent(matched[2]);
    } catch (e) {
      return matched[2];
    }
  }

  function scanDeliver() {
    if (!isLoggedIn.value) {
      uni.navigateTo({ url: '/pages/customer/login' });
      return;
    }
    uni.scanCode({
      success: async (res) => {
        const deviceCode = parseDeviceCode(res.result);
        if (!deviceCode) {
          uni.showToast({ icon: 'none', title: '未识别到回收机二维码' });
          return;
        }
        try {
          await customerApi.scanDevice({ token: token.value, deviceCode });
          uni.showToast({ icon: 'success', title: '已通知终端开箱' });
        } catch (e) {
          console.error('scan device error', e);
          if (!e?.data?.msg && !e?.data?.message) {
            uni.showToast({ icon: 'none', title: e?.message || '扫码绑定失败' });
          }
        }
      },
      fail: () => {
        uni.showToast({ icon: 'none', title: '扫码取消' });
      }
    });
  }

  function doorPickup() {
    if (!isLoggedIn.value) {
      uni.navigateTo({ url: '/pages/customer/login' });
      return;
    }
    uni.navigateTo({ url: '/pages/customer/door-recycle' });
  }

  function goEnvGold() {
    if (!isLoggedIn.value) {
      uni.navigateTo({ url: '/pages/customer/login' });
      return;
    }
    uni.navigateTo({ url: '/pages/customer/env-gold' });
  }

  function goNearbyDevices() {
    if (locationState.value === 'denied') { uni.showToast({ icon: 'none', title: '请开启位置权限' }); return; }
    if (locationState.value !== 'ready') { uni.showToast({ icon: 'none', title: '正在定位，请稍候' }); return; }
    uni.navigateTo({ url: `/pages/customer/nearby-devices?longitude=${longitude.value}&latitude=${latitude.value}` });
  }

  function showDeviceDetail(d) {
    uni.navigateTo({ url: `/pages/customer/device-detail?deviceId=${d.deviceId}&siteType=${d.siteType || 'DEVICE'}&longitude=${longitude.value || ''}&latitude=${latitude.value || ''}` });
  }

  function callService() {
    if (!servicePhone.value) return;
    uni.makePhoneCall({ phoneNumber: servicePhone.value });
  }

  function siteTagClass(item) {
    return item?.siteType === 'DROP_OFF_POINT' ? 'drop-off' : 'machine';
  }

  function displayDeviceName(item) {
    return item?.deviceName || item?.communityName || item?.siteCode || item?.deviceCode || '回收机';
  }

  function boxStatusClass(box) {
    if (box?.maintenanceFlag) return 'maintenance';
    if (box?.fullFlag) return 'full';
    return 'normal';
  }

  // 定位精度阈值（米）：≤GOOD 视为可信定位；≤STRONG 视为强卫星锁定，可接受大幅位移
  const LOC_GOOD_ACCURACY_M = 200;
  const LOC_STRONG_ACCURACY_M = 80;
  const LOC_BIG_MOVE_M = 1000;
  const LOC_LAST_GOOD_MAX_AGE_MS = 30 * 60 * 1000;
  const LOC_STORAGE_KEY = 'xhg_last_good_location';

  function readLastGood() {
    try {
      const raw = uni.getStorageSync(LOC_STORAGE_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (o && Number.isFinite(o.lng) && Number.isFinite(o.lat)) return o;
      return null;
    } catch (e) { return null; }
  }
  function writeLastGood(loc) {
    try { uni.setStorageSync(LOC_STORAGE_KEY, JSON.stringify(loc)); } catch (e) {}
  }
  function haversineMeters(lng1, lat1, lng2, lat2) {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function ensureLocation(done, forceHighAccuracy) {
    const lastGood = readLastGood();
    const finish = (lng, lat, acc) => {
      const now = Date.now();
      const accOk = Number.isFinite(acc);
      const goodAge = lastGood && (now - lastGood.ts) <= LOC_LAST_GOOD_MAX_AGE_MS;
      let chosenLng = lng;
      let chosenLat = lat;
      let chosenAcc = acc;
      let fromLastGood = false;
      if (goodAge) {
        const d = haversineMeters(lng, lat, lastGood.lng, lastGood.lat);
        const freshGood = accOk && acc <= LOC_GOOD_ACCURACY_M;
        const strongMove = accOk && acc <= LOC_STRONG_ACCURACY_M && d > LOC_BIG_MOVE_M;
        // 精度差，或“大幅位移但没有强卫星锁定”（多为室内GPS跳变）→ 沿用上次可信定位
        if (!freshGood || (d > LOC_BIG_MOVE_M && !strongMove)) {
          chosenLng = lastGood.lng; chosenLat = lastGood.lat; chosenAcc = lastGood.accuracy;
          fromLastGood = true;
        }
      }
      longitude.value = chosenLng;
      latitude.value = chosenLat;
      locationAccuracy.value = Number.isFinite(chosenAcc) ? Math.round(chosenAcc) : null;
      usingLastGood.value = fromLastGood;
      locationState.value = 'ready';
      locationTime.value = new Date();
      if (!fromLastGood && Number.isFinite(chosenAcc) && chosenAcc <= LOC_GOOD_ACCURACY_M) {
        writeLastGood({ lng: chosenLng, lat: chosenLat, accuracy: chosenAcc, ts: now });
      }
      done && done();
    };
    const finishNoLocation = () => {
      if (lastGood && (Date.now() - lastGood.ts) <= LOC_LAST_GOOD_MAX_AGE_MS) {
        longitude.value = lastGood.lng; latitude.value = lastGood.lat;
        locationAccuracy.value = Number.isFinite(lastGood.accuracy) ? Math.round(lastGood.accuracy) : null;
        usingLastGood.value = true; locationState.value = 'ready'; locationTime.value = new Date();
      } else if (import.meta.env.DEV) {
        longitude.value = 113.93; latitude.value = 22.54;
        locationAccuracy.value = null; usingLastGood.value = false; locationState.value = 'ready'; locationTime.value = new Date();
      } else {
        locationState.value = 'denied'; nearbyDevices.value = []; usingLastGood.value = false;
      }
      done && done();
    };
    const reqOpts = forceHighAccuracy ? { type: 'gcj02', isHighAccuracy: true, highAccuracyExpireTime: 10000 } : { type: 'gcj02' };
    // #ifdef MP-WEIXIN
    wx.getLocation(Object.assign({}, reqOpts, {
      success: (res) => finish(res.longitude, res.latitude, res.accuracy),
      fail: () => finishNoLocation()
    }));
    // #endif
    // #ifndef MP-WEIXIN
    uni.getLocation(Object.assign({}, reqOpts, {
      success: (res) => finish(res.longitude, res.latitude, res.accuracy),
      fail: () => {
        // #ifdef H5
        finish(113.93, 22.54, null);
        // #endif
        // #ifndef H5
        finishNoLocation();
        // #endif
      }
    }));
    // #endif
  }

  function retryLocation() {
    ensureLocation(() => loadHomepage(), true);
  }

  function formatDistance(meters) {
    if (!meters || meters >= 99999999) return '距离未知';
    return meters >= 1000 ? (meters / 1000).toFixed(1) + 'km' : Math.round(meters) + 'm';
  }
</script>

<style>
  .loc-line { display: block; width: 100%; font-size: 22rpx; color: #98a89c; margin: 0 24rpx 16rpx; }
  .container { min-height: 100vh; background: linear-gradient(180deg, #f2fff8 0%, #f6f7f2 42%, #f7f7f7 100%); padding-bottom: 120rpx; color: #1f2c24; }
  .head-top { position: relative; overflow: hidden; padding: 78rpx 28rpx 32rpx; background: linear-gradient(135deg, #e6f6ff 0%, #e7ffe4 58%, #fff6d8 100%); border-radius: 0 0 42rpx 42rpx; }
  .head-glow { position: absolute; border-radius: 50%; filter: blur(2rpx); opacity: .88; }
  .head-glow-a { width: 230rpx; height: 230rpx; right: -74rpx; top: 26rpx; background: rgba(24, 200, 121, .28); }
  .head-glow-b { width: 170rpx; height: 170rpx; left: -52rpx; bottom: 64rpx; background: rgba(255, 189, 57, .28); }
  .nav-title { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: center; margin-bottom: 22rpx; }
  .brand-title { display: block; font-size: 42rpx; color: #15291d; font-weight: 900; letter-spacing: 1rpx; }
  .eyebrow { display: block; margin-top: 6rpx; font-size: 20rpx; color: #48a16d; letter-spacing: 3rpx; font-weight: 700; }
  .banner { position: relative; z-index: 1; height: 320rpx; border: 6rpx solid #fff; border-radius: 26rpx; overflow: hidden; box-shadow: 0 22rpx 48rpx rgba(68, 125, 82, .18); }
  .banner-img { width: 100%; height: 320rpx; }
  .action-row { position: relative; z-index: 2; display: flex; gap: 20rpx; margin-top: 22rpx; }
  .action-item { flex: 1; min-height: 148rpx; padding: 22rpx 20rpx; border-radius: 28rpx; background: #fff; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; box-shadow: 0 18rpx 42rpx rgba(62, 112, 73, .14); box-sizing: border-box; }
  .action-item.scan { background: linear-gradient(135deg, #ffffff 0%, #effff5 100%); }
  .action-item.door { background: linear-gradient(135deg, #ffffff 0%, #fff8e5 100%); }
  .action-icon { position: relative; width: 78rpx; height: 78rpx; margin-bottom: 10rpx; border-radius: 24rpx; box-sizing: border-box; }
  .action-icon-scan { background: linear-gradient(135deg, #e8fff2, #d5f7e1); box-shadow: inset 0 0 0 2rpx rgba(24, 200, 121, .12); }
  .scan-corner { position: absolute; width: 18rpx; height: 18rpx; border-color: #14a967; border-style: solid; box-sizing: border-box; }
  .scan-corner-a { left: 17rpx; top: 17rpx; border-width: 5rpx 0 0 5rpx; border-radius: 5rpx 0 0 0; }
  .scan-corner-b { right: 17rpx; top: 17rpx; border-width: 5rpx 5rpx 0 0; border-radius: 0 5rpx 0 0; }
  .scan-corner-c { left: 17rpx; bottom: 17rpx; border-width: 0 0 5rpx 5rpx; border-radius: 0 0 0 5rpx; }
  .scan-corner-d { right: 17rpx; bottom: 17rpx; border-width: 0 5rpx 5rpx 0; border-radius: 0 0 5rpx 0; }
  .scan-dot { position: absolute; width: 8rpx; height: 8rpx; border-radius: 3rpx; background: #0e8f58; }
  .dot-a { left: 29rpx; top: 29rpx; }
  .dot-b { right: 29rpx; top: 29rpx; }
  .dot-c { left: 29rpx; bottom: 29rpx; }
  .scan-line { position: absolute; left: 21rpx; right: 21rpx; top: 38rpx; height: 4rpx; border-radius: 999rpx; background: linear-gradient(90deg, rgba(24, 200, 121, 0), #18c879, rgba(24, 200, 121, 0)); }
  .action-icon-door { background: linear-gradient(135deg, #fff5d6, #ffe8a1); box-shadow: inset 0 0 0 2rpx rgba(211, 144, 0, .12); }
  .door-van { position: absolute; left: 13rpx; right: 11rpx; bottom: 18rpx; height: 34rpx; }
  .van-box { position: absolute; left: 0; bottom: 8rpx; width: 35rpx; height: 23rpx; border-radius: 7rpx 5rpx 5rpx 7rpx; background: #f2a900; }
  .van-cabin { position: absolute; right: 0; bottom: 8rpx; width: 24rpx; height: 20rpx; border-radius: 5rpx 9rpx 5rpx 4rpx; background: #d77c16; }
  .van-cabin::before { content: ''; position: absolute; left: 5rpx; top: 4rpx; width: 9rpx; height: 7rpx; border-radius: 2rpx; background: rgba(255, 255, 255, .82); }
  .van-wheel { position: absolute; bottom: 0; width: 12rpx; height: 12rpx; border-radius: 50%; background: #594221; box-shadow: inset 0 0 0 3rpx #f7d36a; }
  .wheel-a { left: 8rpx; }
  .wheel-b { right: 7rpx; }
  .door-pin { position: absolute; right: 14rpx; top: 12rpx; width: 18rpx; height: 18rpx; border-radius: 50% 50% 50% 0; background: #18c879; transform: rotate(-45deg); }
  .door-pin::after { content: ''; position: absolute; left: 6rpx; top: 6rpx; width: 6rpx; height: 6rpx; border-radius: 50%; background: #fff; }
  .action-text { font-size: 30rpx; color: #1f2c24; font-weight: 800; }
  .action-desc { margin-top: 6rpx; font-size: 22rpx; color: #7b8c80; }
  .env-gold-card { position: relative; overflow: hidden; background: linear-gradient(135deg, #0fbf68 0%, #45d680 56%, #f7d36a 100%); margin: 24rpx 24rpx 22rpx; border-radius: 32rpx; padding: 32rpx; display: flex; flex-direction: column; box-shadow: 0 18rpx 44rpx rgba(18, 150, 82, .2); }
  .gold-orbit { position: absolute; right: -50rpx; top: -54rpx; width: 190rpx; height: 190rpx; border: 28rpx solid rgba(255,255,255,.2); border-radius: 50%; }
  .gold-header { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: center; }
  .gold-label { font-size: 28rpx; color: rgba(255,255,255,0.94); font-weight: 700; }
  .gold-arrow { font-size: 24rpx; color: rgba(255,255,255,0.9); }
  .gold-amount { position: relative; z-index: 1; font-size: 64rpx; color: #fff; font-weight: 900; margin-top: 18rpx; letter-spacing: 1rpx; }
  .gold-stats { position: relative; z-index: 1; display: flex; justify-content: space-between; color: rgba(255,255,255,0.92); font-size: 24rpx; margin-top: 16rpx; }
  .nearby-section { margin: 0 24rpx; padding-top: 6rpx; }
  .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; }
  .section-kicker { display: block; font-size: 18rpx; color: #65b982; letter-spacing: 3rpx; font-weight: 800; }
  .section-title { display: block; margin-top: 4rpx; font-size: 32rpx; font-weight: 900; color: #1f2c24; }
  .section-more { font-size: 24rpx; color: #18a95d; font-weight: 700; }
  .device-item { display: flex; align-items: center; background: linear-gradient(180deg, #ffffff 0%, #fbfdfb 100%); border: 2rpx solid rgba(24, 200, 121, .10); border-radius: 24rpx; padding: 26rpx; margin-bottom: 20rpx; box-shadow: 0 16rpx 36rpx rgba(38, 92, 62, .16); }
  .device-dot { width: 18rpx; height: 18rpx; margin-right: 16rpx; border-radius: 50%; background: #18c879; box-shadow: 0 0 0 10rpx rgba(24, 200, 121, .1); }
  .location-tip { color: #7c8a80; font-size: 26rpx; padding: 34rpx 20rpx; text-align: center; background: #f5fbf6; border-radius: 22rpx; }
  .device-item:last-child { border-bottom: none; }
  .device-info { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .device-name { font-size: 29rpx; color: #1f2c24; font-weight: 800; }
  .site-tag { display: inline-block; margin-right: 10rpx; padding: 3rpx 12rpx; border-radius: 14rpx; font-size: 20rpx; vertical-align: middle; }
  .site-tag.machine { background: #e4f1e8; color: #1f7a4d; }
  .site-tag.drop-off { background: #fff1df; color: #b85e16; }
  .device-address { font-size: 24rpx; color: #8a968e; margin-top: 8rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .box-status-list { display: flex; flex-wrap: wrap; gap: 8rpx; margin-top: 12rpx; }
  .box-status-item { display: flex; align-items: center; max-width: 180rpx; height: 34rpx; padding: 0 10rpx; border-radius: 10rpx; font-size: 19rpx; font-weight: 700; }
  .box-status-item.normal { background: #eefbf3; color: #17894f; }
  .box-status-item.full { background: #fff0ed; color: #d13d2f; }
  .box-status-item.maintenance { background: #f2f4f7; color: #667085; }
  .box-type-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .device-right { display: flex; flex-direction: column; align-items: flex-end; margin-left: 18rpx; }
  .device-distance { font-size: 22rpx; color: #18a95d; font-weight: 800; }
  .device-detail { font-size: 24rpx; color: #93a18f; margin-top: 8rpx; }
  .tab-row { display: flex; padding: 8rpx; margin-bottom: 22rpx; border-radius: 24rpx; background: rgba(255,255,255,.96); box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab-item { flex: 1; text-align: center; padding: 20rpx 0; border-radius: 18rpx; font-size: 26rpx; font-weight: 800; color: #738074; }
  .tab-item.active { color: #fff; font-weight: 900; background: #3a9a62; box-shadow: 0 8rpx 18rpx rgba(58, 154, 98, .18); }
  .empty-tip { text-align: center; color: #8a968e; font-size: 24rpx; padding: 44rpx 0; }
  .service-phone { margin: 28rpx 24rpx 0; padding: 24rpx 26rpx; border-radius: 26rpx; background: linear-gradient(135deg, rgba(255,255,255,.96), rgba(241,252,246,.96)); display: flex; align-items: center; justify-content: space-between; box-shadow: 0 12rpx 32rpx rgba(74, 90, 68, .08); border: 2rpx solid rgba(24, 169, 93, .08); }
  .service-phone-left { display: flex; align-items: center; min-width: 0; }
  .service-phone-icon { flex-shrink: 0; width: 58rpx; height: 58rpx; margin-right: 16rpx; border-radius: 20rpx; background: #e7f8ee; color: #18a95d; text-align: center; line-height: 58rpx; font-size: 30rpx; font-weight: 900; }
  .service-phone-title { display: block; color: #1f2c24; font-size: 26rpx; font-weight: 900; }
  .service-phone-desc { display: block; margin-top: 4rpx; color: #8a968e; font-size: 21rpx; }
  .service-phone-right { display: flex; align-items: center; flex-shrink: 0; margin-left: 18rpx; }
  .service-phone-number { color: #18a95d; font-size: 25rpx; font-weight: 900; }
  .service-phone-arrow { margin-left: 8rpx; color: #9aaca1; font-size: 24rpx; font-weight: 900; }
  .page-loading { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 999; background: #f4faf6; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .loading-logo { font-size: 36rpx; font-weight: 900; color: #18a95d; margin-bottom: 32rpx; letter-spacing: 2rpx; }
  .loading-spinner { width: 72rpx; height: 72rpx; border: 6rpx solid rgba(24, 200, 121, .18); border-top-color: #18c879; border-radius: 50%; animation: page-loading-spin .9s linear infinite; }
  .loading-text { margin-top: 28rpx; font-size: 26rpx; color: #7c8a80; }
  @keyframes page-loading-spin { to { transform: rotate(360deg); } }
</style>
