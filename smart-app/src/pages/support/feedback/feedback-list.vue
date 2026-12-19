<template>
  <view class="page">
    <view v-if="records.length" class="list">
      <view v-for="item in records" :key="item.feedbackId" class="card">
        <view class="head">
          <text class="time">{{ item.createTime }}</text>
          <text class="status" :class="{ replied: item.status === 1 }">{{ item.statusName }}</text>
        </view>
        <text class="content">{{ item.feedbackContent }}</text>
        <view v-if="attachmentUrls(item).length" class="attachments">
          <image
            v-for="(img, imgIndex) in attachmentUrls(item)"
            :key="imgIndex"
            class="attach-img"
            :src="img"
            mode="aspectFill"
            @click="previewImage(attachmentUrls(item), imgIndex)"
          />
        </view>
        <view v-else-if="item.feedbackAttachment" class="attachments attachment-text">附件：{{ item.feedbackAttachment }}</view>
        <view v-if="item.reply" class="reply">
          <text class="reply-label">平台回复</text>
          <text class="reply-text">{{ item.reply }}</text>
          <text class="reply-time">{{ item.replyTime }}</text>
        </view>
      </view>
    </view>
    <view v-else class="empty">暂无反馈记录</view>
    <button class="add-btn" @click="goAdd">提交新反馈</button>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { feedbackApi } from './feedback-api';

  const records = ref([]);

  async function load() {
    const token = uni.getStorageSync('customer_token');
    if (!token) {
      uni.redirectTo({ url: '/pages/customer/login' });
      return;
    }
    const res = await feedbackApi.listFeedback({ token, pageNum: 1, pageSize: 50 });
    records.value = res.data?.list || [];
  }

  function attachmentUrls(item) {
    const files = Array.isArray(item?.attachments) ? item.attachments : [];
    const urls = files.map((file) => file?.fileUrl).filter((u) => typeof u === 'string' && u.startsWith('http'));
    if (urls.length) {
      return urls;
    }
    const raw = item?.feedbackAttachment;
    if (typeof raw !== 'string' || !raw.trim()) {
      return [];
    }
    return raw
      .split(',')
      .map((u) => u.trim())
      .filter((u) => u.startsWith('http'));
  }

  function previewImage(urls, index) {
    uni.previewImage({ urls, current: urls[index] });
  }

  function goAdd() {
    uni.redirectTo({ url: '/pages/support/feedback/feedback-form' });
  }

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 140rpx; box-sizing: border-box; }
  .list { display: flex; flex-direction: column; gap: 20rpx; }
  .card { background: #fff; border-radius: 22rpx; padding: 26rpx; box-shadow: 0 10rpx 28rpx rgba(112, 86, 22, .07); }
  .head { display: flex; justify-content: space-between; align-items: center; }
  .time { color: #9a8f78; font-size: 23rpx; }
  .status { padding: 6rpx 16rpx; border-radius: 999rpx; background: #fff1bf; color: #9b6a00; font-size: 22rpx; }
  .status.replied { background: #e8f7e9; color: #288248; }
  .content { display: block; margin-top: 18rpx; color: #2c281f; font-size: 29rpx; line-height: 1.55; }
  .attachments { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 14rpx; }
  .attachment-text { color: #8f8065; font-size: 23rpx; word-break: break-all; }
  .attach-img { width: 144rpx; height: 144rpx; border-radius: 12rpx; background: #f8f4ed; }
  .reply { margin-top: 20rpx; padding: 20rpx; border-radius: 16rpx; background: #f8f5eb; }
  .reply-label { display: block; color: #8a5a00; font-weight: 700; font-size: 25rpx; }
  .reply-text { display: block; margin-top: 10rpx; color: #333; font-size: 26rpx; line-height: 1.5; }
  .reply-time { display: block; margin-top: 10rpx; color: #aaa; font-size: 22rpx; }
  .empty { text-align: center; color: #a59a83; margin-top: 220rpx; }
  .add-btn { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(30rpx + env(safe-area-inset-bottom)); background: #f2ae1c; color: #fff; border-radius: 44rpx; }
</style>
