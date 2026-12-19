<template>
  <view class="page">
    <view class="steps"><text>预约上门回收</text><text>完成回收</text><text>奖励到账</text></view>
    <view class="card"><text class="title">选择回收品类</text><view class="grid"><view v-for="c in categories" :key="c" class="option" :class="{active: category===c}" @click="category=c">{{ c }}</view></view></view>
    <view class="card"><text class="title">选择重量区间</text><view v-for="w in weights" :key="w" class="weight" :class="{active: weight===w}" @click="weight=w">{{ w }}</view></view>
    <button class="next" :disabled="!category || !weight" @click="next">下一步</button>
  </view>
</template>
<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  const defaultCategories = ['衣服', '裤子', '床单被套', '其他纺织物'];
  const categories = ref(defaultCategories);
  const weights = ['25-50kg', '50-100kg', '100kg以上', '其它数量自行填写'];
  const category = ref('');
  const weight = ref('');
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
    }
  });
  function next() { uni.navigateTo({ url: `/pages/customer/door-appointment?category=${encodeURIComponent(category.value)}&weight=${encodeURIComponent(weight.value)}` }); }
</script>
<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx; }
  .steps { display: flex; justify-content: space-around; background: #fff7d6; border-radius: 20rpx; padding: 24rpx; color: #8a6400; font-size: 26rpx; }
  .card { background: #fff; border-radius: 20rpx; padding: 28rpx; margin-top: 24rpx; }
  .title { font-size: 32rpx; font-weight: bold; color: #222; display: block; margin-bottom: 20rpx; }
  .grid { display: flex; flex-wrap: wrap; gap: 18rpx; }
  .option { width: 45%; text-align: center; padding: 26rpx 0; border: 2rpx solid #eee; border-radius: 18rpx; }
  .weight { display: flex; justify-content: space-between; padding: 26rpx; border: 2rpx solid #eee; border-radius: 18rpx; margin-bottom: 16rpx; }
  .active { border-color: #f4b400; background: #fff7d6; color: #8a6400; }
  .next { margin-top: 40rpx; background: #f4b400; color: #fff; border-radius: 44rpx; }
  .next[disabled] { background: #ddd; }
</style>
