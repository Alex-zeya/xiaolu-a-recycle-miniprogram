<template>
  <view class="eco-page page">
    <view v-if="records.length" class="list">
      <view v-for="item in records" :key="item.feedbackId" class="card">
        <view class="head"><view class="dot" :class="{ answered: item.status === 1 }"></view>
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
    <view v-else class="empty"><image class="eco-empty-art" src="/static/images/eco/mail.png" mode="aspectFit" />暂无反馈记录</view>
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

<style scoped>
  .page { background: var(--eco-canvas); padding: 20rpx var(--eco-gutter) calc(160rpx + env(safe-area-inset-bottom)); box-sizing: border-box; }
  .list { margin-left: 12rpx; border-left: 3rpx solid #c8e0d8; padding-left: 36rpx; }
  .dot { position: absolute; top: 38rpx; left: -52rpx; width: 18rpx; height: 18rpx; border-radius: 50%; border: 6rpx solid var(--eco-canvas); background: #eda737; }
  .answered { background: var(--eco-accent); }
  .card { position: relative; margin-bottom: 28rpx; background: #fff; border-radius: 6rpx 28rpx 28rpx; padding: 26rpx; }
  .head { display: flex; justify-content: space-between; align-items: center; }
  .time { color: var(--eco-muted); font-size: 24rpx; }
  .status { padding: 6rpx 16rpx; border-radius: 999rpx; background: #fff2cf; color: #8a5916; font-size: 24rpx; }
  .status.replied { background: var(--eco-tint); color: var(--eco-accent); }
  .content { display: block; margin-top: 18rpx; color: var(--eco-ink); font-size: 29rpx; line-height: 1.55; }
  .attachments { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 14rpx; }
  .attachment-text { color: var(--eco-muted); font-size: 24rpx; word-break: break-all; }
  .attach-img { width: 144rpx; height: 144rpx; border-radius: 12rpx; background: var(--eco-canvas); }
  .reply { margin-top: 20rpx; padding: 20rpx; border-radius: 20rpx 6rpx 20rpx 20rpx; background: #e6f8f0; }
  .reply-label { display: block; color: var(--eco-accent); font-weight: 700; font-size: 25rpx; }
  .reply-text { display: block; margin-top: 10rpx; color: var(--eco-ink); font-size: 26rpx; line-height: 1.5; }
  .reply-time { display: block; margin-top: 10rpx; color: var(--eco-muted); font-size: 24rpx; }
  .empty { text-align: center; color: var(--eco-muted); margin-top: 220rpx; }
  .add-btn { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(30rpx + env(safe-area-inset-bottom)); background: var(--eco-accent); color: #fff; border-radius: 44rpx; }
</style>
