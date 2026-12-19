<template>
  <view class="page">
    <view class="service-grid">
      <view class="service-card" @click="callService">
        <view class="service-icon">☎</view>
        <text class="service-title">电话客服</text>
        <text class="service-time">{{ serviceTime }}</text>
      </view>
      <view class="service-card" @click="onlineService">
        <view class="service-icon">💬</view>
        <text class="service-title">在线客服</text>
        <text class="service-time">{{ serviceTime }}</text>
      </view>
    </view>

    <view class="faq-panel">
      <view class="faq-title">常见问题</view>
      <view v-for="group in faqGroups" :key="group.category" class="faq-group">
        <view class="group-title">{{ group.category }}</view>
        <view v-for="item in group.items" :key="item.helpDocId || item.question" class="faq-item" @click="toggle(item)">
          <view class="question-row">
            <text>{{ item.question }}</text>
            <text class="arrow" :class="{ open: opened[item.question] }">></text>
          </view>
          <view v-if="opened[item.question]" class="answer">{{ item.answer }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const servicePhone = ref('400-888-1024');
  const serviceTime = ref('工作日9:00-12:00、13:30-18:00');
  const faqGroups = ref([]);
  const opened = ref({});

  async function load() {
    const res = await customerApi.helpCenter({});
    servicePhone.value = res.data?.servicePhone || servicePhone.value;
    serviceTime.value = res.data?.serviceTime || serviceTime.value;
    faqGroups.value = res.data?.faqGroups || [];
  }

  function isServiceTime() {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    return minutes >= 9 * 60 && minutes <= 21 * 60;
  }

  function assertServiceTime() {
    if (isServiceTime()) return true;
    uni.showModal({ title: '不在服务时间', content: `客服服务时间：${serviceTime.value}\n当前仅可查看FAQ。`, showCancel: false });
    return false;
  }

  function callService() {
    if (!assertServiceTime()) return;
    uni.makePhoneCall({ phoneNumber: servicePhone.value });
  }

  function onlineService() {
    if (!assertServiceTime()) return;
    uni.navigateTo({ url: '/pages/support/feedback/feedback-form' });
  }

  function toggle(item) {
    opened.value = { ...opened.value, [item.question]: !opened.value[item.question] };
  }

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx; box-sizing: border-box; }
  .service-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20rpx; }
  .service-card { padding: 30rpx 20rpx; border-radius: 24rpx; background: linear-gradient(135deg, #fff7d2, #fff); box-shadow: 0 10rpx 28rpx rgba(112, 86, 22, .08); text-align: center; }
  .service-icon { width: 78rpx; height: 78rpx; line-height: 78rpx; margin: 0 auto 16rpx; border-radius: 50%; background: #f2ae1c; color: #fff; font-size: 38rpx; }
  .service-title { display: block; color: #2c281f; font-size: 30rpx; font-weight: 800; }
  .service-time { display: block; margin-top: 12rpx; color: #8f8065; font-size: 22rpx; line-height: 1.4; }
  .faq-panel { margin-top: 26rpx; padding: 28rpx; border-radius: 24rpx; background: #fff; box-shadow: 0 10rpx 28rpx rgba(112, 86, 22, .06); }
  .faq-title { color: #2c281f; font-size: 34rpx; font-weight: 800; margin-bottom: 18rpx; }
  .group-title { padding: 22rpx 0 10rpx; color: #9b6a00; font-size: 26rpx; font-weight: 800; }
  .faq-item { border-bottom: 2rpx solid #f2ead8; }
  .faq-item:last-child { border-bottom: none; }
  .question-row { min-height: 88rpx; display: flex; justify-content: space-between; align-items: center; color: #343027; font-size: 28rpx; }
  .arrow { color: #c7b47d; transform: rotate(0deg); transition: transform .2s; }
  .arrow.open { transform: rotate(90deg); }
  .answer { padding: 0 0 24rpx; color: #746b59; line-height: 1.7; font-size: 25rpx; }
</style>
