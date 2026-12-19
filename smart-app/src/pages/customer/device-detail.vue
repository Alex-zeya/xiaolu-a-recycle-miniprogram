<template>
  <view class="eco-page container">
    <view v-if="loading" class="eco-empty">正在加载回收点…</view>
    <view v-else-if="!detail" class="eco-empty" @tap="loadDetail">
      暂时无法加载回收点<text class="eco-retry">重新加载</text>
    </view>
    <view v-else class="hero-card">
      <view class="hero-top">
        <view class="hero-main">
          <text class="site-tag">{{ detail.siteTypeName || '回收机' }}</text>
          <text class="title">{{ displayDeviceName(detail) }}</text>
          <text v-if="detail.siteCode || detail.deviceCode" class="code">{{ detail.siteType === 'DEVICE' ? '站点编码' : '编号' }} {{ detail.siteCode || detail.deviceCode }}</text>
        </view>
        <view class="marker">
          <image class="landmark" mode="aspectFit" :src="detail.siteType === 'DROP_OFF_POINT' ? '/static/images/eco/store.png' : '/static/images/eco/machine.png'" />
          <view class="distance-pill">{{ formatDistance(detail.distanceMeters) }}</view>
        </view>
      </view>
      <view class="hero-info">
        <view class="info-row">
          <text class="info-label">地址</text>
          <text class="info-value">{{ detail.address || '地址待更新' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">服务时间</text>
          <text class="info-value">{{ detail.operatingStart || '00:00' }} - {{ detail.operatingEnd || '23:59' }}</text>
        </view>
      </view>
      <view class="actions">
        <button class="save-btn" :class="{ saved }" @tap="toggleFavorite(detail)">
          <uni-icons :type="saved ? 'star-filled' : 'star'" :color="saved ? '#ac7400' : '#0f65ad'" size="18" />
          {{ saved ? '已设常用' : '设为常用' }}
        </button>
        <button class="nav-btn" @tap="openLocation">导航至此</button>
      </view>
    </view>
    <view v-if="detail" class="card">
      <text class="section-title">回收品类</text>
      <view v-if="!detail.boxes || !detail.boxes.length" class="info-value">暂无品类信息</view>
      <view v-else class="box-grid">
        <view class="box-item" v-for="b in detail.boxes || []" :key="b.boxType" :class="boxStatusClass(b)">
          <image class="box-icon-img" :src="materialIcon(b.boxTypeName, b.boxType)" mode="aspectFit" />
          <text class="box-name">{{ b.boxTypeName }}</text>
          <text v-if="detail.siteType === 'DEVICE'" class="box-price">{{ boxPriceText(b) }}</text>
          <text v-if="b.maintenanceFlag || b.fullFlag" class="tag" :class="boxStatusClass(b)">{{ b.maintenanceFlag ? '维护' : '满箱' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
  /* global uni */
  import { computed, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { materialIcon } from '@/lib/material-art';
  import { useFavoriteSites } from '@/lib/favorite-sites';

  const { isFavorite, toggleFavorite } = useFavoriteSites();
  const detail = ref(null);
  const loading = ref(true);
  const saved = computed(() => isFavorite(detail.value));
  let params;
  onLoad((options) => {
    params = {
      deviceId: Number(options.deviceId),
      siteType: options.siteType || 'DEVICE',
      longitude: options.longitude || null,
      latitude: options.latitude || null,
    };
    loadDetail();
  });

  async function loadDetail() {
    loading.value = true;
    try {
      const res = await customerApi.deviceDetail(params);
      detail.value = res.data?.deviceId != null ? res.data : null;
    } catch {
      detail.value = null;
    } finally {
      loading.value = false;
    }
  }

  function formatDistance(meters) {
    if (meters == null || meters === '' || meters >= 99999999) return '距离未知';
    return meters >= 1000 ? (meters / 1000).toFixed(1) + ' km' : Math.round(meters) + ' m';
  }

  function openLocation() {
    const point = detail.value;
    if (!point.latitude || !point.longitude) {
      uni.showToast({ icon: 'none', title: '暂无坐标' });
      return;
    }
    uni.openLocation({
      latitude: Number(point.latitude),
      longitude: Number(point.longitude),
      name: displayDeviceName(point),
      address: point.address,
    });
  }

  function boxPriceText(box) { if (box?.unitPrice === null || box?.unitPrice === undefined || box?.unitPrice === '') return '价格待更新'; return `¥${formatPrice(box.unitPrice)}/${Number(box?.boxType) === 0 ? '个' : '公斤'}`; }
  function formatPrice(price) { return Number(price || 0).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1'); }
  function displayDeviceName(item) {
    return item.deviceName || item.communityName || item.siteCode || item.deviceCode || item.siteTypeName || '回收机';
  }
  function boxStatusClass(box) { if (box?.maintenanceFlag) return 'maintenance'; if (box?.fullFlag) return 'full'; return 'normal'; }
</script>

<style scoped>
  .container { background: linear-gradient(#d7efff, #fff 680rpx); padding: 0 30rpx 44rpx; box-sizing: border-box; }
  .hero-card { position: relative; overflow: hidden; padding: 32rpx 2rpx; margin-bottom: 22rpx; display: flex; flex-direction: column; }
  .hero-top { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: center; gap: 24rpx; }
  .hero-main { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .title { margin-top: 12rpx; font-size: 40rpx; line-height: 1.25; color: var(--eco-ink); font-weight: 650; }
  .marker { text-align: center; flex-shrink: 0; }
  .landmark { width: 186rpx; height: 182rpx; display: block; }
  .site-tag { align-self: flex-start; display: inline-block; padding: 5rpx 14rpx; border-radius: 14rpx; background: white; color: var(--eco-accent); font-size: 24rpx; font-weight: 600; }
  .code { margin-top: 10rpx; color: var(--eco-muted); font-size: 24rpx; }
  .distance-pill { position: relative; z-index: 1; flex-shrink: 0; padding: 9rpx 16rpx; border-radius: 999rpx; background: #ffeb97; color: #564319; font-size: 26rpx; font-weight: 650; }
  .hero-info { position: relative; z-index: 1; margin-top: 28rpx; padding: 20rpx 22rpx; border-radius: 20rpx; background: rgba(255,255,255,.72); }
  .info-row { display: flex; align-items: flex-start; }
  .info-row + .info-row { margin-top: 14rpx; }
  .info-label { flex-shrink: 0; width: 116rpx; color: var(--eco-muted); font-size: 24rpx; }
  .info-value { flex: 1; min-width: 0; color: var(--eco-ink); font-size: 25rpx; line-height: 1.45; }
  .actions { display: flex; gap: 18rpx; margin-top: 26rpx; }
  .actions button { display: flex; align-items: center; justify-content: center; gap: 10rpx; border-radius: 32rpx; height: 94rpx; padding: 0; margin: 0; font-size: 28rpx; font-weight: 600; }
  .save-btn { width: 264rpx; color: #0f65ad; border: 1px solid #b0d6c9; background: #fff; }
  .save-btn.saved { color: #805800; border-color: #ffe7a7; background: #fff5d6; }
  .nav-btn { flex: 1; background: var(--eco-accent); color: white; }
  .card { background: #fff; padding: 12rpx 0; margin-bottom: 20rpx; display: flex; flex-direction: column; }
  .section-title { font-size: 32rpx; color: var(--eco-ink); font-weight: bold; margin-bottom: 20rpx; }
  .box-grid { display: flex; flex-wrap: wrap; }
  .box-item { width: 30%; min-height: 208rpx; margin: 0 1.5% 20rpx; background: #f0f7ff; border-radius: 22rpx; padding: 18rpx 8rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; box-sizing: border-box; border: 2rpx solid transparent; }
  .box-item.full { background: #fff7f5; border-color: #ffd8d2; }
  .box-item.maintenance { background: var(--eco-canvas); border-color: #e5e7eb; }
  .box-item.maintenance .box-icon-img { filter: grayscale(1); opacity: .58; }
  .box-icon-img { width: 76rpx; height: 76rpx; }
  .box-name { max-width: 100%; font-size: 24rpx; color: var(--eco-ink); margin-top: 10rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .box-item.full .box-name { color: #d13d2f; }
  .box-item.maintenance .box-name { color: #667085; }
  .box-price { max-width: 100%; margin-top: 6rpx; color: var(--eco-accent); font-size: 24rpx; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .box-item.full .box-price { color: #d13d2f; }
  .box-item.maintenance .box-price { color: #8a94a3; }
  .tag { margin-top: 8rpx; color: #fff; border-radius: 18rpx; padding: 2rpx 12rpx; font-size: 24rpx; }
  .tag.full { background: #e34d3d; }
  .tag.maintenance { background: #98a2b3; }
</style>
