<template>
  <view class="eco-page recycle">
    <view class="intro">
      <text class="eco-title">预约上门取件</text>
      <text class="guide">填写预约 · 上门称重 · 环保金到账</text>
      <image class="truck" src="/static/images/eco/van.png" mode="aspectFit" />
    </view>
    <view class="materials">
      <text class="title">回收什么物品？</text>
      <view class="grid">
        <view v-for="c in categories" :key="c" class="option eco-press" :class="{ active: category === c }" @tap="category = c">
          <image class="goods" :src="materialIcon(c)" mode="aspectFit" />
          <text>{{ c }}</text>
          <view v-if="category === c" class="check"/>
        </view>
      </view>
    </view>
    <view class="block">
      <text class="title">大概有多重？</text>
      <view v-for="(w, index) in weights" :key="w" class="weight eco-press" :class="{ chosen: weight === w }" @tap="weight = w">
        <view class="scale" :class="{ custom: index === 3 }">
          <view v-for="bar in 3" :key="bar" :class="{ filled: bar <= index + 1 }"/>
        </view>
        <text>{{ w === '其它数量自行填写' ? '自定义重量' : w }}</text>
        <view class="radio"/>
      </view>
    </view>
    <button class="eco-primary next" :disabled="!category || !weight" @tap="next">下一步，预约取件</button>
  </view>
</template>

<script setup>
  /* global uni */
  import { ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { materialIcon } from '@/lib/material-art';

  const defaultCategories = ['衣服', '裤子', '床单被套', '其他纺织物'];
  const categories = ref(defaultCategories);
  const weights = ['25-50kg', '50-100kg', '100kg以上', '其它数量自行填写'];
  const category = ref('');
  const weight = ref('');
  // 只带回仍有效的选项。预约时间、照片和下单确认均由用户重新填写。
  let previousCategory = '';
  onLoad((options) => {
    previousCategory = decodeURIComponent(options.category || '');
    const previousWeight = decodeURIComponent(options.weight || '');
    if (weights.includes(previousWeight)) weight.value = previousWeight;
  });

  onShow(async () => {
    const token = uni.getStorageSync('customer_token');
    if (!token) return;
    try {
      const r = await customerApi.settings({ token });
      const priceMap = r.data?.doorRecycleReferencePrice;
      const keys = priceMap && typeof priceMap === 'object' ? Object.keys(priceMap) : [];
      if (keys.length) {
        categories.value = keys;
        if (category.value && !keys.includes(category.value)) category.value = '';
      }
    } catch (e) {
      console.error('load door categories error', e);
    } finally {
      if (!category.value && categories.value.includes(previousCategory)) category.value = previousCategory;
      previousCategory = '';
    }
  });
  function next() {
    uni.navigateTo({
      url: `/pages/customer/door-appointment?category=${encodeURIComponent(
        category.value,
      )}&weight=${encodeURIComponent(weight.value)}`,
    });
  }
</script>

<style scoped>
  .recycle { padding: 0 32rpx calc(44rpx + env(safe-area-inset-bottom)); background: linear-gradient(#fff3cf, #fff8e4 226rpx, white 480rpx); }
  .intro { display: flex; position: relative; flex-direction: column; justify-content: center; min-height: 214rpx; padding-right: 204rpx; }
  .eco-title { font-size: 44rpx; }
  .guide { font-size: 24rpx; color: #785f2c; margin-top: 12rpx; }
  .truck { position: absolute; right: -8rpx; width: 214rpx; height: 210rpx; top: 0; transform: rotate(-6deg); }
  .title { display: block; font-size: 34rpx; font-weight: 650; margin-bottom: 24rpx; }
  .materials { margin: 36rpx 0 54rpx; }
  .grid { display: flex; flex-wrap: wrap; gap: 16rpx; }
  .option { position: relative; box-sizing: border-box; width: calc(50% - 8rpx); display: flex; align-items: center; padding: 18rpx; gap: 16rpx; border: 3rpx solid transparent; background: #f4f6f4; border-radius: 24rpx; font-weight: 550; }
  .goods { width: 100rpx; height: 100rpx; flex-shrink: 0; }
  .option text { flex: 1; min-width: 0; }
  .active { background: #e8f4ff; border-color: var(--eco-accent); color: #135990; }
  .check { position: absolute; top: 12rpx; right: 16rpx; width: 10rpx; height: 18rpx; border: solid var(--eco-accent); border-width: 0 4rpx 4rpx 0; transform: rotate(42deg); }
  .weight { display: flex; align-items: center; min-height: 100rpx; gap: 24rpx; font-size: 30rpx; padding: 0 6rpx; }
  .weight + .weight { border-top: 1px solid var(--eco-line); }
  .scale { display: flex; align-items: flex-end; width: 46rpx; gap: 5rpx; }
  .scale view { height: 16rpx; width: 10rpx; background: #e2eef9; border-radius: 4rpx; }
  .scale view:nth-child(2) { height: 26rpx; }
  .scale view:last-child { height: 36rpx; }
  .scale .filled { background: #338ed9; }
  .custom { transform: rotate(45deg); justify-content: center; }
  .custom .filled { display: none; }
  .custom .filled:last-child { display: block; width: 12rpx; height: 30rpx; border-radius: 4rpx 4rpx 0 0; }
  .custom .filled:last-child::after { content: ''; display: block; transform: translateY(32rpx); border: 6rpx solid transparent; border-top: 9rpx solid #338ed9; }
  .radio { margin-left: auto; width: 40rpx; height: 40rpx; border: 3rpx solid #c1d2e3; border-radius: 50%; box-sizing: border-box; }
  .chosen { color: var(--eco-accent); font-weight: 650; }
  .chosen .radio { border: 12rpx solid var(--eco-accent); }
  .next { margin-top: 48rpx; }
</style>
