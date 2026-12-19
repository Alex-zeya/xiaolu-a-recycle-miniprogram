<template>
  <view class="eco-page nearby">
    <view class="finder">
      <view class="eco-tabs">
        <image class="map" src="/static/images/eco/map.png" mode="aspectFit" />
        <view class="eco-tab" :class="{ 'is-selected': activeTab === 'device' }" @tap="switchTab('device')">回收机</view>
        <view class="eco-tab" :class="{ 'is-selected': activeTab === 'dropoff' }" @tap="switchTab('dropoff')">交投点</view>
      </view>
      <view class="tools">
        <view class="search">
          <uni-icons type="search" size="19" color="#4a6b8a" />
          <input v-model="query" class="query" placeholder="搜索名称、地址或编号" placeholder-style="color:#5e7891" confirm-type="search" maxlength="64" />
          <view v-if="query" class="clear" aria-label="清空搜索" role="button" @tap="query = ''">
            <uni-icons type="clear" size="17" color="#7290aa" />
          </view>
        </view>
        <button class="frequent" :class="{ selected: onlyFavorites }" @tap="onlyFavorites = !onlyFavorites">
          <uni-icons :type="onlyFavorites ? 'star-filled' : 'star'" size="17" :color="onlyFavorites ? '#ffdc70' : '#15629a'" />常用
        </button>
      </view>
    </view>
    <view v-if="loading" class="eco-empty">正在查找回收点…</view>
    <view v-else-if="error" class="eco-empty" @tap="loadDevices">{{ error }}<text class="eco-retry">重试</text></view>
    <view v-else-if="results.length" class="stations">
      <view v-for="d in results" :key="d.deviceId" class="row"><eco-station :point="d" :favorite="isFavorite(d)" @select="goDetail" /></view>
    </view>
    <view v-else-if="devices.length" class="eco-empty">
      <image class="eco-empty-art finder-art" src="/static/images/eco/snow-finder.png" mode="aspectFit" />
      <text v-if="keyword">没有找到匹配的{{ activeTab === 'device' ? '回收机' : '交投点' }}</text>
      <text v-else>还没有常用{{ activeTab === 'device' ? '回收机' : '交投点' }}，可在详情页设为常用</text>
      <text class="eco-retry" @tap="resetSearch">查看全部</text>
    </view>
    <view v-else class="eco-empty"><image class="eco-empty-art finder-art" src="/static/images/eco/snow-finder.png" mode="aspectFit" />暂无{{ activeTab === 'device' ? '回收机' : '交投点' }}</view>
  </view>
</template>

<script setup>
  /* global uni, wx */
  import { computed, ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  import { useFavoriteSites } from '@/lib/favorite-sites';
  import EcoStation from '@/components/eco-station/index.vue';

  const loading = ref(true);
  const error = ref('');
  let requestId = 0;
  const devices = ref([]);
  const longitude = ref(null);
  const latitude = ref(null);
  const activeTab = ref('device');
  const { isFavorite } = useFavoriteSites();
  const query = ref('');
  const onlyFavorites = ref(false);
  const normalize = (value) => String(value ?? '').toLowerCase().replace(/\s+/g, '');
  const keyword = computed(() => normalize(query.value));
  const results = computed(() => devices.value.filter((point) => {
    if (onlyFavorites.value && !isFavorite(point)) return false;
    return !keyword.value || [point.deviceName, point.communityName, point.address, point.siteCode, point.deviceCode]
      .some((field) => normalize(field).includes(keyword.value));
  }));

  function resetSearch() {
    query.value = '';
    onlyFavorites.value = false;
  }

  onLoad((options) => {
    activeTab.value = options.tab === 'dropoff' ? 'dropoff' : 'device';
    longitude.value = options.longitude || null;
    latitude.value = options.latitude || null;
  });

  onShow(() => {
    loadDevices();
  });

  async function loadDevices() {
    const id = ++requestId;
    loading.value = true;
    error.value = '';
    try {
      if (!longitude.value || !latitude.value) {
        await ensureLocation();
      }
      if (!longitude.value || !latitude.value) { if (id === requestId) error.value = '请开启位置权限'; return; }
      const res = await customerApi.nearbyDevices({ longitude: longitude.value, latitude: latitude.value, siteType: activeTab.value === 'device' ? 'DEVICE' : 'DROP_OFF_POINT' });
      if (id === requestId) devices.value = res.data || [];
    } catch (e) {
      if (id === requestId) error.value = '暂时无法加载回收点';
    } finally {
      if (id === requestId) loading.value = false;
    }
  }

  function switchTab(tab) { if (activeTab.value === tab) return; activeTab.value = tab; loadDevices(); }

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
</script>

<style scoped>
  .finder-art { width: 272rpx; height: 272rpx; margin-bottom: 32rpx; }
  .nearby { padding-bottom: 48rpx; background: #f3f7fb; }
  .finder { position: sticky; top: var(--window-top, 0px); z-index: 2; background: linear-gradient(#d7efff 44%, #f3f7fb); padding: 0 28rpx 12rpx; }
  .eco-tabs { position: relative; padding: 34rpx 0; gap: 20rpx; }
  .tools, .search, .clear, .frequent { display: flex; align-items: center; }
  .tools { gap: 16rpx; }
  .search, .frequent { height: 88rpx; background: white; border: 1px solid #dae9f7; box-sizing: border-box; border-radius: 24rpx; }
  .search { flex: 1; min-width: 0; padding-left: 24rpx; }
  .query { flex: 1; min-width: 0; margin-left: 12rpx; height: 84rpx; font-size: 26rpx; color: var(--eco-ink); }
  .clear { width: 82rpx; height: 86rpx; justify-content: center; }
  .frequent { margin: 0; padding: 0 22rpx; gap: 8rpx; font-weight: 600; font-size: 26rpx; color: #15629a; }
  .frequent.selected { background: #115d9b; border-color: #115d9b; color: #fff; }
  .map { position: absolute; width: 186rpx; height: 158rpx; right: 8rpx; top: 0; }
  .eco-tab { width: 188rpx; text-align: center; border-radius: 46rpx; font-weight: 600; background: #fff; color: #245f94; }
  .eco-tab.is-selected { background: #1275c3; color: white; }
  .eco-tab.is-selected::after { display: none; }
  .stations { padding: 10rpx 28rpx; }
  .row { padding: 0 26rpx; background: white; border-radius: 24rpx; margin-bottom: 18rpx; }
</style>
