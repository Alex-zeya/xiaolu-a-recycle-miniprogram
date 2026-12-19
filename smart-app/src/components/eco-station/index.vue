<template>
  <view class="station eco-press" @tap="$emit('select', point)">
    <view class="cover" :class="{ depot }">
      <image class="picture" mode="aspectFit" :src="depot ? '/static/images/eco/store.png' : '/static/images/eco/machine.png'" />
    </view>
    <view class="info">
      <view class="station-title">
        <text v-if="favorite" class="favorite">常用</text>
        <text class="name">{{ point.deviceName || point.communityName || point.siteCode || point.deviceCode || (depot ? '交投点' : '回收机') }}</text>
      </view>
      <text class="address">{{ point.address || '地址待更新' }}</text>
      <view v-if="!depot && point.boxes && point.boxes.length" class="tags">
        <text v-for="box in point.boxes" :key="box.boxType" class="tag" :class="{ full: box.fullFlag, maintenance: box.maintenanceFlag }">{{ box.boxTypeName || '品类' }}{{ box.maintenanceFlag ? '·维护' : box.fullFlag ? '·已满' : '' }}</text>
      </view>
    </view>
    <view class="distance">{{ distance }}<view class="eco-chevron" /></view>
  </view>
</template>

<script setup>
  import { computed } from 'vue';
  const props = defineProps({ point: { type: Object, required: true }, favorite: Boolean });
  defineEmits(['select']);
  const depot = computed(() => props.point.siteType === 'DROP_OFF_POINT');
  const distance = computed(() => {
    const meters = props.point.distanceMeters;
    if (meters == null || meters === '' || meters >= 99999999) return '详情';
    return meters >= 1000 ? (meters / 1000).toFixed(1) + ' km' : Math.round(meters) + ' m';
  });
</script>

<style scoped>
  .station { padding: 28rpx 0; display: flex; gap: 18rpx; align-items: center; }
  .cover { flex-shrink: 0; width: 114rpx; height: 124rpx; border-radius: 24rpx; background: #edf6ff; display: flex; align-items: center; justify-content: center; }
  .picture { width: 104rpx; height: 110rpx; }
  .depot { background: #e8f5f1; }
  .depot .picture { width: 62rpx; height: 62rpx; }
  .info { flex: 1; min-width: 0; }
  .name, .address { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .station-title { display: flex; align-items: center; gap: 10rpx; }
  .favorite { flex-shrink: 0; color: #76591d; font-size: 22rpx; font-weight: 600; padding: 2rpx 9rpx; background: #fff2c6; border-radius: 8rpx; }
  .name { min-width: 0; font-size: 30rpx; font-weight: 600; }
  .address { font-size: 24rpx; margin-top: 6rpx; color: var(--eco-muted); }
  .tags { display: flex; flex-wrap: wrap; gap: 8rpx; margin-top: 12rpx; }
  .tag { font-size: 24rpx; padding: 3rpx 8rpx; color: #13775f; background: #e9f8f0; border-radius: 8rpx; }
  .full { background: #fff3ce; color: #955414; }
  .maintenance { color: #9f463b; background: #ffefea; }
  .distance { flex-shrink: 0; display: flex; align-items: center; font-weight: 600; font-size: 25rpx; color: var(--eco-accent); }
  .eco-chevron { color: #9db2c2; margin-left: 12rpx; }
</style>
