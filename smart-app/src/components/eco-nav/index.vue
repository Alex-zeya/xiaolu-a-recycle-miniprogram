<template>
  <view class="nav" :style="{ paddingTop: top + 'px', height: height + 'px', paddingRight: right + 'px' }">
    <view v-if="back" class="back eco-press" aria-label="返回首页" @click="$emit('back')"><view class="eco-chevron" /></view>
    <view v-if="logo" class="mark"><eco-mascot portrait /></view>
    <text class="name" :class="{ large }">{{ title }}</text>
    <image v-if="art" class="illustration" :src="art" mode="aspectFit" />
  </view>
</template>

<script setup>
  /* global uni, wx */
  import EcoMascot from '@/components/eco-mascot/index.vue';
  import { ref } from 'vue';
  import { onResize } from '@dcloudio/uni-app';
  defineProps({ title: String, logo: Boolean, back: Boolean, large: Boolean, art: String });
  defineEmits(['back']);
  const top = ref(0);
  const height = ref(52);
  const right = ref(16);
  // #ifdef MP-WEIXIN
  function measureNav() {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : uni.getSystemInfoSync();
    const capsule = wx.getMenuButtonBoundingClientRect();
    top.value = win.statusBarHeight || 0;
    height.value = capsule?.height && capsule.top >= top.value ? (capsule.top - top.value) * 2 + capsule.height : 44;
    right.value = capsule?.left > 0 && capsule.left < win.windowWidth ? win.windowWidth - capsule.left + 12 : 112;
  }
  measureNav();
  onResize(measureNav);
  // #endif
</script>

<style scoped>
  .nav { position: relative; display: flex; align-items: center; padding-left: 34rpx; box-sizing: content-box; color: #123955; }
  .illustration { width: 112rpx; height: 112rpx; margin-left: 18rpx; transform: translateY(10rpx) rotate(8deg); }
  .mark { position: relative; width: 60rpx; height: 60rpx; margin-right: 12rpx; border-radius: 50%; overflow: hidden; border: 3rpx solid #fff; flex-shrink: 0; }
  .name { font-size: 36rpx; font-weight: 700; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .large { font-size: 44rpx; letter-spacing: 1rpx; }
  .back { width: 84rpx; height: 84rpx; border-radius: 50%; background: rgba(255,255,255,.8); display: flex; justify-content: center; align-items: center; }
  .back .eco-chevron { transform: rotate(-135deg); width: 18rpx; height: 18rpx; }
</style>
