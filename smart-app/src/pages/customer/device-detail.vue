<template>
  <view class="container">
    <view class="hero-card">
      <view class="hero-top">
        <view class="hero-main">
          <text class="site-tag">{{ detail.siteTypeName || '回收机' }}</text>
          <text class="title">{{ displayDeviceName(detail) }}</text>
          <text class="code" v-if="detail.siteType === 'DEVICE'">站点编码 {{ detail.siteCode || detail.deviceCode }}</text>
          <text class="code" v-else>编号 {{ detail.deviceCode }}</text>
        </view>
        <view class="distance-pill">{{ formatDistance(detail.distanceMeters) }}</view>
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
      <button class="nav-btn" @click="openLocation">导航至此</button>
    </view>
    <view class="card">
      <text class="section-title">回收品类</text>
      <view class="box-grid">
        <view class="box-item" v-for="b in detail.boxes || []" :key="b.boxType" :class="boxStatusClass(b)">
          <image class="box-icon-img" :src="boxIcon(b)" mode="aspectFit" />
          <text class="box-name">{{ b.boxTypeName }}</text>
          <text v-if="detail.siteType === 'DEVICE'" class="box-price">{{ boxPriceText(b) }}</text>
          <text v-if="b.maintenanceFlag || b.fullFlag" class="tag" :class="boxStatusClass(b)">{{ b.maintenanceFlag ? '维护' : '满箱' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  const detail = ref({});
  const longitude = ref(null);
  const latitude = ref(null);
  const boxIconMap = {
    0: 'bottle',
    1: 'clothes',
    2: 'paper',
    3: 'metal',
    4: 'plastic',
    5: 'glass',
    6: 'garbage',
    7: 'phone',
    8: 'foodwaste',
    101: 'clothes',
    102: 'clothes',
    201: 'paper',
    202: 'paper',
    401: 'plastic',
    402: 'plastic',
  };
  onLoad(async (options) => { longitude.value = options.longitude || null; latitude.value = options.latitude || null; const res = await customerApi.deviceDetail({ deviceId: Number(options.deviceId), siteType: options.siteType || 'DEVICE', longitude: longitude.value, latitude: latitude.value }); detail.value = res.data || {}; });
  function formatDistance(meters) { if (!meters || meters >= 99999999) return '距离未知'; return meters >= 1000 ? (meters / 1000).toFixed(1) + 'km' : Math.round(meters) + 'm'; }
  function openLocation() { if (!detail.value.latitude || !detail.value.longitude) { uni.showToast({ icon: 'none', title: '暂无坐标' }); return; } uni.openLocation({ latitude: Number(detail.value.latitude), longitude: Number(detail.value.longitude), name: displayDeviceName(detail.value), address: detail.value.address }); }
  function boxIcon(box) { const name = boxIconName(box); const status = box?.maintenanceFlag ? 'unabled' : 'nor'; return `/static/images/terminal-types/com_home_ic_${name}_${status}.png`; }
  function boxPriceText(box) { if (box?.unitPrice === null || box?.unitPrice === undefined || box?.unitPrice === '') return '价格待更新'; return `¥${formatPrice(box.unitPrice)}/${Number(box?.boxType) === 0 ? '个' : '公斤'}`; }
  function formatPrice(price) { return Number(price || 0).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1'); }
  function displayDeviceName(item) { const name = item?.deviceName || item?.communityName || item?.siteCode || item?.deviceCode || '回收机'; const siteCode = item?.siteCode; return siteCode && siteCode !== name ? name + ' ' + siteCode : name; }
  function boxIconName(box) {
    const byType = boxIconMap[Number(box?.boxType)];
    if (byType) return byType;
    const name = String(box?.boxTypeName || '');
    if (name.includes('饮料瓶') || name.includes('瓶')) return 'bottle';
    if (name.includes('纺织') || name.includes('衣')) return 'clothes';
    if (name.includes('纸')) return 'paper';
    if (name.includes('金属')) return 'metal';
    if (name.includes('塑料')) return 'plastic';
    if (name.includes('玻璃')) return 'glass';
    if (name.includes('有害')) return 'garbage';
    if (name.includes('手机')) return 'phone';
    if (name.includes('厨余')) return 'foodwaste';
    if (name.includes('可回收')) return 'recycled';
    return 'other';
  }
  function boxStatusClass(box) { if (box?.maintenanceFlag) return 'maintenance'; if (box?.fullFlag) return 'full'; return 'normal'; }
</script>

<style>
  .container { min-height: 100vh; background: linear-gradient(180deg, #eefcf4 0%, #f6f7f2 44%, #f5f5f5 100%); padding: 22rpx; box-sizing: border-box; }
  .hero-card { position: relative; overflow: hidden; background: linear-gradient(135deg, #ffffff 0%, #effff5 68%, #fff8e5 100%); border-radius: 28rpx; padding: 30rpx; margin-bottom: 22rpx; display: flex; flex-direction: column; box-shadow: 0 18rpx 44rpx rgba(45, 105, 62, .12); }
  .hero-top { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: flex-start; gap: 20rpx; }
  .hero-main { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .title { margin-top: 12rpx; font-size: 40rpx; line-height: 1.25; color: #1f2c24; font-weight: 900; }
  .site-tag { align-self: flex-start; display: inline-block; padding: 5rpx 14rpx; border-radius: 14rpx; background: #e4f1e8; color: #12884e; font-size: 22rpx; font-weight: 800; }
  .code { margin-top: 10rpx; color: #7b8c80; font-size: 23rpx; }
  .distance-pill { position: relative; z-index: 1; flex-shrink: 0; padding: 9rpx 16rpx; border-radius: 999rpx; background: #18a95d; color: #fff; font-size: 23rpx; font-weight: 900; }
  .hero-info { position: relative; z-index: 1; margin-top: 28rpx; padding: 20rpx 22rpx; border-radius: 20rpx; background: rgba(255,255,255,.72); }
  .info-row { display: flex; align-items: flex-start; }
  .info-row + .info-row { margin-top: 14rpx; }
  .info-label { flex-shrink: 0; width: 116rpx; color: #7b8c80; font-size: 24rpx; }
  .info-value { flex: 1; min-width: 0; color: #2f3d35; font-size: 25rpx; line-height: 1.45; }
  .nav-btn { position: relative; z-index: 1; margin-top: 26rpx; height: 78rpx; line-height: 78rpx; background: #07c160; color: #fff; border-radius: 40rpx; font-size: 28rpx; font-weight: 900; }
  .card { background: #fff; border-radius: 18rpx; padding: 28rpx; margin-bottom: 20rpx; display: flex; flex-direction: column; }
  .section-title { font-size: 32rpx; color: #222; font-weight: bold; margin-bottom: 20rpx; }
  .box-grid { display: flex; flex-wrap: wrap; }
  .box-item { width: 30%; min-height: 208rpx; margin: 0 1.5% 20rpx; background: #f7fbf8; border-radius: 14rpx; padding: 18rpx 8rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; box-sizing: border-box; border: 2rpx solid transparent; }
  .box-item.full { background: #fff7f5; border-color: #ffd8d2; }
  .box-item.maintenance { background: #f5f6f7; border-color: #e5e7eb; }
  .box-icon-img { width: 76rpx; height: 76rpx; }
  .box-name { max-width: 100%; font-size: 24rpx; color: #333; margin-top: 10rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .box-item.full .box-name { color: #d13d2f; }
  .box-item.maintenance .box-name { color: #667085; }
  .box-price { max-width: 100%; margin-top: 6rpx; color: #18a95d; font-size: 22rpx; font-weight: 900; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .box-item.full .box-price { color: #d13d2f; }
  .box-item.maintenance .box-price { color: #8a94a3; }
  .tag { margin-top: 8rpx; color: #fff; border-radius: 18rpx; padding: 2rpx 12rpx; font-size: 20rpx; }
  .tag.full { background: #e34d3d; }
  .tag.maintenance { background: #98a2b3; }
</style>
