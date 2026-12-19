<template>
  <view class="eco-page container">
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

<style scoped>
  .container { background: #fffdf6; padding: 38rpx 40rpx calc(64rpx + env(safe-area-inset-bottom)); }
  .content { border-top: 5rpx solid #143e63; padding-top: 34rpx; overflow-wrap: anywhere; }
  .title { font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif; font-size: 40rpx; text-wrap: balance; line-height: 1.45; font-weight: bold; color: var(--eco-ink); display: block; margin-bottom: 16rpx; }
  .time { font-size: 24rpx; color: var(--eco-muted); display: block; margin-bottom: 32rpx; padding-bottom: 30rpx; border-bottom: 1px solid #dedfd6; }
  .html-content { font-size: 32rpx; color: #2f4962; line-height: 1.9; overflow-x: auto; }
  .empty { text-align: center; padding: 80rpx; font-size: 28rpx; color: var(--eco-muted); }
</style>
