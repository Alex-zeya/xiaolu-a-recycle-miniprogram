<template>
  <view class="container">
    <view class="content" v-if="detail.title">
      <text class="title">{{ detail.title }}</text>
      <text class="time">{{ detail.publishTime }}</text>
      <view class="html-content">
        <rich-text :nodes="detail.contentHtml"></rich-text>
      </view>
    </view>
    <view class="empty" v-else>加载中...</view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const detail = ref({});

  onLoad((options) => {
    const newsId = options.newsId;
    if (newsId) loadDetail(newsId);
  });

  async function loadDetail(id) {
    try {
      const res = await customerApi.newsDetail({ newsId: Number(id) });
      detail.value = res.data || {};
    } catch (e) {
      console.error(e);
    }
  }
</script>

<style>
  .container { min-height: 100vh; background: #fff; padding: 30rpx; }
  .title { font-size: 40rpx; font-weight: bold; color: #333; display: block; margin-bottom: 16rpx; }
  .time { font-size: 24rpx; color: #999; display: block; margin-bottom: 30rpx; }
  .html-content { font-size: 30rpx; color: #444; line-height: 1.8; }
  .empty { text-align: center; padding: 80rpx; font-size: 28rpx; color: #999; }
</style>
