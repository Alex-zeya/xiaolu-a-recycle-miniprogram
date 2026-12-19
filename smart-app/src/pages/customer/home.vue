<template>
  <view class="eco-page home">
    <view class="mast">
      <eco-nav :title="APP_NAME" logo />
      <view class="scene">
        <image class="landscape" src="/static/images/eco/park.jpg" mode="scaleToFill" />
        <view class="hero-mascot"><eco-mascot /></view>
        <view class="intro">
          <view class="headline">让旧物<text class="highlight">新生</text></view>
          <text class="slogan">回收闲置，攒下环保金</text>
        </view>
      </view>
    </view>

    <view class="content">
      <view class="actions">
        <view class="action scan eco-press" @click="scanDeliver">
          <text class="action-name">扫码投递</text>
          <text class="caption">扫回收机二维码开箱</text>
          <image class="action-icon" src="/static/images/eco/scan.png" mode="aspectFit" />
          <view class="circle"><image class="arrow" src="/static/images/eco/arrow-white.png" /></view>
        </view>
        <view class="action door eco-press" @click="doorPickup">
          <text class="action-name">上门回收</text>
          <text class="caption">预约骑手上门取件</text>
          <image class="action-icon" src="/static/images/eco/van.png" mode="aspectFit" />
          <view class="circle"><image class="arrow" src="/static/images/eco/arrow.png" /></view>
        </view>
      </view>

      <view class="wallet eco-press" @click="goEnvGold">
        <view class="wallet-head">
          <image class="coin" src="/static/images/eco/coin.png" />
          <text class="gold-title">我的环保金</text>
          <text class="amount">{{ isLoggedIn && summaryReady ? '¥' + packetAmount : '—' }}</text>
          <view class="redeem">{{ isLoggedIn ? '去兑换' : '去登录' }}<view class="eco-chevron" /></view>
        </view>
        <view v-if="isLoggedIn" class="stats">
          <view class="stat"><text class="value">{{ summaryReady ? orderCount : '—' }}</text><text>回收次数</text></view>
          <view class="stat"><text class="value">{{ summaryReady ? '¥' + totalIncome : '—' }}</text><text>累计收益</text></view>
          <view class="stat"><text class="value">{{ summaryReady ? '¥' + balance : '—' }}</text><text>可提现</text></view>
        </view>
      </view>

      <view class="nearby">
        <view class="section-head">
          <image class="pin" src="/static/images/eco/map.png" mode="aspectFit" />
          <text class="eco-title">附近回收点</text>
          <view class="more eco-press" @click="goNearbyDevices">查看全部<view class="eco-chevron" /></view>
        </view>
        <text v-if="locationDisplay && locationReady" class="location">{{ locationDesc || ("经度 " + longitude + " 纬度 " + latitude) }}{{ accText }} {{ locationTimeText }}{{ usingLastGood ? "（沿用上一定位）" : "" }}</text>
        <view class="stations">
          <view class="eco-tabs">
            <view class="eco-tab" :class="{ 'is-selected': nearbyTab === 'device' }" @click="nearbyTab = 'device'">回收机</view>
            <view class="eco-tab" :class="{ 'is-selected': nearbyTab === 'dropoff' }" @click="nearbyTab = 'dropoff'">交投点</view>
          </view>
          <view v-if="locationState === 'denied'" class="empty" @click="retryLocation"><image class="eco-empty-art" src="/static/images/eco/snow-finder.png" mode="aspectFit" />开启定位后可查看附近回收点<text class="eco-retry">重新定位</text></view>
          <view v-else-if="locationState === 'locating' || isLoading" class="empty">正在查找附近回收点…</view>
          <view v-else-if="homeError" class="empty" @click="loadHomepage">回收点加载失败<text class="eco-retry">重新加载</text></view>
          <view v-else-if="!currentNearbyList.length" class="empty">附近暂无{{ nearbyTab === 'device' ? '回收机' : '交投点' }}</view>
          <view v-else>
            <view v-for="d in currentNearbyList" :key="d.deviceId" class="row">
              <eco-station :point="d" :favorite="isFavorite(d)" @select="showDeviceDetail" />
            </view>
          </view>
        </view>
      </view>

      <view v-if="banners.length" class="banner">
        <swiper
          class="banner-swiper"
          :indicator-dots="true"
          indicator-color="rgba(255,255,255,.68)"
          indicator-active-color="#145787"
          :autoplay="true"
          :interval="3000"
          :duration="500"
          circular
        >
          <swiper-item v-for="(b, i) in banners" :key="i">
            <image class="banner-img" :src="b.imageUrl" mode="aspectFill" />
          </swiper-item>
        </swiper>
      </view>

      <view v-if="servicePhone" class="hotline eco-press" @click="callService">
        <image class="headset" src="/static/images/eco/headset.png" />
        <text>客服热线 {{ servicePhone }}</text><view class="eco-chevron" />
      </view>
    </view>
  </view>
</template>

<script>
  export default { name: 'CustomerHome' };
</script>

<script setup>
  import EcoMascot from '@/components/eco-mascot/index.vue';
  /* global uni, wx */
  import { computed, ref } from 'vue';
  import EcoNav from '@/components/eco-nav/index.vue';
  import { useFavoriteSites } from '@/lib/favorite-sites';
  import EcoStation from '@/components/eco-station/index.vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { APP_NAME, refreshBrandConfig } from '@/lib/brand-config';

  const banners = ref([]);
  const packetAmount = ref('0.00');
  const balance = ref('0.00');
  const orderCount = ref(0);
  const totalIncome = ref('0.00');
  const { isFavorite } = useFavoriteSites();
  const nearbyDevices = ref([]);
  const nearbyDropOffs = ref([]);
  const nearbyTab = ref('device');
  const servicePhone = ref('');
  const isLoggedIn = ref(false);
  const token = ref('');
  const locationState = ref('locating');
  const locationReady = computed(() => locationState.value === 'ready');
  const isLoading = ref(true);
  const summaryReady = ref(false);
  const homeError = ref(false);
  let lastRequest = 0;
  const money = value => Number(value || 0).toFixed(2);
  const locationTime = ref(null);
  const locationDesc = ref("");
  const locationDisplay = ref(false);
  const locationAccuracy = ref(null);
  const usingLastGood = ref(false);
  const locationTimeText = computed(() => (locationTime.value ? locationTime.value.toTimeString().slice(0, 8) : ""));
  const accText = computed(() => (locationAccuracy.value != null ? "（±" + locationAccuracy.value + "米）" : ""));
  const longitude = ref(null);
  const latitude = ref(null);
  const currentNearbyList = computed(() => (nearbyTab.value === 'device' ? nearbyDevices.value : nearbyDropOffs.value));

  onShow(() => {
    const workerToken = uni.getStorageSync('worker_token');
    const customerToken = uni.getStorageSync('customer_token');
    if (workerToken && !customerToken) {
      uni.reLaunch({ url: workerHomeUrl() });
      return;
    }
    if (customerToken !== token.value) {
      summaryReady.value = false;
      lastRequest++;
    }
    token.value = customerToken || '';
    isLoggedIn.value = !!token.value;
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
      if (locationState.value !== 'ready') {
        longitude.value = null;
        latitude.value = null;
        loadHomepage(); // 用户拒绝定位时，仍加载账户信息与客服热线。
        return;
      }
      const moved = !seeded || Math.abs(longitude.value - seedLng) > 1e-6 || Math.abs(latitude.value - seedLat) > 1e-6;
      if (moved) loadHomepage();
    });
    loadBanners();
    refreshBrandConfig();
  });

  function workerHomeUrl() {
    try {
      const workerInfo = JSON.parse(uni.getStorageSync('worker_info') || '{}');
      return workerInfo.maintenancePermission ? '/pages/worker/maintenance-home' : '/pages/worker/mine';
    } catch (e) {
      return '/pages/worker/mine';
    }
  }

  async function loadHomepage() {
    const request = ++lastRequest;
    homeError.value = false;
    isLoading.value = true;
    try {
      const res = await customerApi.homepage({ token: token.value, longitude: longitude.value, latitude: latitude.value });
      if (request !== lastRequest) return;
      packetAmount.value = money(res.data.packetAmount);
      balance.value = money(res.data.balance);
      summaryReady.value = true;
      locationDesc.value = res.data.locationDesc || "";
      locationDisplay.value = res.data.locationDisplay === true;
      orderCount.value = res.data.orderCount || 0;
      totalIncome.value = money(res.data.totalIncome);
      nearbyDevices.value = res.data.nearbyDevices || [];
      nearbyDropOffs.value = res.data.nearbyDropOffs || [];
      servicePhone.value = res.data.servicePhone || servicePhone.value;
    } catch (e) {
      if (request === lastRequest) homeError.value = true;
      console.error('load homepage error', e);
    } finally {
      if (request === lastRequest) isLoading.value = false;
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
    uni.navigateTo({ url: `/pages/customer/nearby-devices?tab=${nearbyTab.value}&longitude=${longitude.value}&latitude=${latitude.value}` });
  }

  function showDeviceDetail(d) {
    uni.navigateTo({ url: `/pages/customer/device-detail?deviceId=${d.deviceId}&siteType=${d.siteType || 'DEVICE'}&longitude=${longitude.value || ''}&latitude=${latitude.value || ''}` });
  }

  function callService() {
    if (!servicePhone.value) return;
    uni.makePhoneCall({ phoneNumber: servicePhone.value });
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
    try { uni.setStorageSync(LOC_STORAGE_KEY, JSON.stringify(loc)); } catch { /* 缓存不可用时仍使用本次定位。 */ }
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
</script>

<style scoped>
  .home { background: #fff; padding-bottom: 40rpx; }
  .mast { background: #bce6ff; }
  .scene { height: 416rpx; position: relative; }
  .landscape { position: absolute; width: 100%; height: 100%; }
  .hero-mascot { position: absolute; width: 344rpx; height: 332rpx; right: 24rpx; top: 2rpx; }
  .intro { position: absolute; top: 72rpx; left: 36rpx; color: #123954; }
  .headline { font-size: 64rpx; line-height: 1.24; letter-spacing: -1rpx; font-weight: 900; transform: skewX(-5deg); }
  .highlight { position: relative; color: #0875c7; z-index: 1; }
  .highlight::after { content: ''; position: absolute; background: #ffe379; left: 0; right: -6rpx; height: 18rpx; border-radius: 100%; bottom: 5rpx; z-index: -1; transform: rotate(-4deg); }
  .slogan { margin-top: 16rpx; display: block; font-size: 26rpx; color: #315879; font-weight: 500; }
  .content { position: relative; margin-top: -62rpx; padding: 0 var(--eco-gutter); }
  .actions { display: flex; gap: 16rpx; margin: 0 -12rpx; border: 12rpx solid white; border-radius: 44rpx; background: white; }
  .action { position: relative; flex: 1; height: 250rpx; padding: 24rpx 0 0 26rpx; box-sizing: border-box; border-radius: var(--eco-radius); overflow: hidden; }
  .scan { background: linear-gradient(116deg,#0b64bf,#219aef); color: white; }
  .door { background: linear-gradient(115deg,#aeefd9,#d7f8da); color: #104f47; }
  .action-name { display: block; font-size: 39rpx; line-height: 1.35; font-weight: 750; }
  .caption { position: relative; z-index: 1; display: block; margin-top: 5rpx; font-size: 24rpx; }
  .door .caption { color: #286458; }
  .action-icon { position: absolute; width: 126rpx; height: 126rpx; bottom: 6rpx; right: 18rpx; }
  .door .action-icon { width: 148rpx; height: 148rpx; bottom: 0; }
  .circle { position: absolute; bottom: 24rpx; left: 26rpx; border-radius: 50%; background: rgba(255,255,255,.23); width: 52rpx; height: 52rpx; display: flex; align-items: center; justify-content: center; }
  .door .circle { background: rgba(255,255,255,.58); }
  .arrow { width: 34rpx; height: 34rpx; }
  .wallet { margin-top: 12rpx; padding: 24rpx 26rpx; background: linear-gradient(108deg,#edf6ff,#f1f8ff); border-radius: 26rpx; }
  .wallet-head, .stats, .section-head, .more, .redeem, .hotline { display: flex; align-items: center; }
  .coin { width: 56rpx; height: 56rpx; margin-right: 10rpx; flex-shrink: 0; }
  .gold-title { font-weight: 600; font-size: 29rpx; flex-shrink: 0; }
  .amount { margin: 0 14rpx; font-weight: 750; font-size: 39rpx; letter-spacing: -.8rpx; overflow-wrap: anywhere; }
  .redeem { margin-left: auto; flex-shrink: 0; padding: 10rpx 18rpx 10rpx 24rpx; background: white; border-radius: 32rpx; color: #0967af; font-size: 25rpx; font-weight: 600; }
  .stats { margin-top: 22rpx; }
  .stat { flex: 1; min-width: 0; text-align: center; font-size: 24rpx; color: var(--eco-muted); }
  .stat + .stat { border-left: 1px solid #d4e6f5; }
  .value { display: block; overflow-wrap: anywhere; color: var(--eco-ink); font-size: 32rpx; font-weight: 650; margin-bottom: 4rpx; }
  .nearby { margin-top: 34rpx; }
  .section-head { gap: 8rpx; }
  .pin { width: 66rpx; height: 66rpx; }
  .headset { width: 38rpx; height: 38rpx; }
  .more { margin-left: auto; font-size: 25rpx; color: var(--eco-muted); padding: 12rpx 0; }
  .location { display: block; margin-top: 8rpx; font-size: 23rpx; color: var(--eco-muted); }
  .stations { margin-top: 4rpx; }
  .eco-tabs { gap: 46rpx; }
  .eco-tab.is-selected::after { bottom: 8rpx; }
  .row + .row { border-top: 1px solid var(--eco-line); }
  .empty { padding: 46rpx 0; text-align: center; font-size: 26rpx; color: var(--eco-muted); }
  .banner { margin-top: 26rpx; border-radius: var(--eco-radius); overflow: hidden; }
  .banner-swiper, .banner-img { width: 100%; height: 234rpx; }
  .hotline { justify-content: center; gap: 12rpx; padding-top: 42rpx; font-size: 26rpx; color: var(--eco-body); }
</style>
