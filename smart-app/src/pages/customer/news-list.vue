<template>
  <view class="container">
    <view class="news-hero">
      <text class="hero-kicker">RECYCLE NEWS</text>
      <text class="hero-title">动态资讯</text>
      <text class="hero-desc">了解回收活动、设备公告和环保知识</text>
    </view>
    <view class="list">
      <view class="item" v-for="n in list" :key="n.newsId" @click="goDetail(n.newsId)">
        <image class="cover" :src="n.coverImage" mode="aspectFill" v-if="n.coverImage" />
        <view class="cover-placeholder" v-else>NEWS</view>
        <view class="info">
          <text class="title">{{ n.title }}</text>
          <text class="time">{{ n.publishTime }}</text>
        </view>
      </view>
    </view>
    <view class="loading" v-if="loading">加载中...</view>
    <view class="empty" v-if="!loading && list.length === 0">暂无资讯</view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const list = ref([]);
  const loading = ref(false);
  const pageNum = ref(1);
  const hasMore = ref(true);

  onShow(() => {
    pageNum.value = 1;
    loadData();
  });

  async function loadData() {
    loading.value = true;
    try {
      const res = await customerApi.newsList({ pageNum: pageNum.value, pageSize: 10 });
      const data = res.data.list || [];
      if (pageNum.value === 1) {
        list.value = data;
      } else {
        list.value = list.value.concat(data);
      }
      hasMore.value = data.length >= 10;
    } catch (e) {
      console.error(e);
    } finally {
      loading.value = false;
    }
  }

  function goDetail(id) {
    uni.navigateTo({ url: '/pages/customer/news-detail?newsId=' + id });
  }

  function onReachBottom() {
    if (!hasMore.value || loading.value) return;
    pageNum.value++;
    loadData();
  }
</script>

<style>
  .container { min-height: 100vh; background: linear-gradient(180deg, #f1fff7 0%, #f7f7f7 48%, #f7f7f7 100%); padding: 24rpx; box-sizing: border-box; }
  .news-hero { position: relative; overflow: hidden; margin-bottom: 24rpx; padding: 38rpx 32rpx; border-radius: 32rpx; background: linear-gradient(135deg, #e6f6ff 0%, #e7ffe4 58%, #fff6d8 100%); box-shadow: 0 16rpx 36rpx rgba(77, 111, 70, .1); }
  .news-hero::after { content: ''; position: absolute; right: -50rpx; top: -60rpx; width: 190rpx; height: 190rpx; border-radius: 50%; background: rgba(24, 200, 121, .24); }
  .hero-kicker { display: block; font-size: 20rpx; letter-spacing: 4rpx; color: #55ad78; font-weight: 800; }
  .hero-title { display: block; margin-top: 8rpx; font-size: 42rpx; color: #15291d; font-weight: 900; }
  .hero-desc { display: block; margin-top: 12rpx; font-size: 24rpx; color: #718077; }
  .item { background: #fff; border-radius: 28rpx; margin-bottom: 20rpx; overflow: hidden; display: flex; padding: 22rpx; box-shadow: 0 12rpx 32rpx rgba(74, 90, 68, .08); }
  .cover, .cover-placeholder { width: 200rpx; height: 140rpx; border-radius: 20rpx; margin-right: 22rpx; flex-shrink: 0; }
  .cover-placeholder { display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #effff5, #fff8e5); color: #18a95d; font-size: 24rpx; font-weight: 900; letter-spacing: 2rpx; }
  .info { flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
  .title { font-size: 29rpx; color: #25332a; font-weight: 800; line-height: 1.45; }
  .time { font-size: 22rpx; color: #8b998f; }
  .loading, .empty { text-align: center; padding: 40rpx; font-size: 26rpx; color: #8b998f; }
</style>
