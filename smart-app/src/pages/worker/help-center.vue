<template>
  <view class="page">
    <uni-nav-bar title="帮助中心" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="hero-card">
      <view>
        <text class="hero-title">骑手帮助中心</text>
        <text class="hero-desc">取货、上门回收、结算和异常申报问题都可以在这里查看。</text>
      </view>
      <view class="hero-badge">FAQ</view>
    </view>

    <view class="service-grid">
      <view class="service-card" @click="callService">
        <view class="service-icon">☎</view>
        <text class="service-title">电话客服</text>
        <text class="service-time">{{ serviceTime }}</text>
      </view>
      <view class="service-card" @click="onlineService">
        <view class="service-icon">✎</view>
        <text class="service-title">问题反馈</text>
        <text class="service-time">提交现场问题和凭证</text>
      </view>
    </view>

    <view class="tips-card">
      <text class="tips-title">处理原则</text>
      <text class="tips-text">上门回收无需用户端确认，骑手现场报价提交后会直接扣骑手账户并入账用户环保金。</text>
    </view>

    <view class="faq-panel">
      <view class="panel-title">常见问题</view>
      <view v-if="!faqGroups.length" class="empty">暂无帮助内容</view>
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
  import { workerApi } from './worker-api';

  const servicePhone = ref('076-9832-54822');
  const serviceTime = ref('周一至周日9:00-21:00');
  const faqGroups = ref([]);
  const opened = ref({});

  function token() {
    return uni.getStorageSync('worker_token');
  }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    const res = await workerApi.helpCenter({ token: token() });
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

  function goBack() {
    uni.navigateBack();
  }

  function toggle(item) {
    opened.value = { ...opened.value, [item.question]: !opened.value[item.question] };
  }

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: linear-gradient(180deg, #fff5d7 0%, #f7f1e3 48%, #f5f5f5 100%); padding: 24rpx; box-sizing: border-box; }
  .hero-card { padding: 34rpx; border-radius: 32rpx; background: radial-gradient(circle at 86% 8%, rgba(255, 224, 105, .75) 0, rgba(255, 224, 105, 0) 38%), linear-gradient(135deg, #2e2617, #6b5521); color: #fff; display: flex; justify-content: space-between; align-items: flex-start; box-shadow: 0 18rpx 44rpx rgba(82, 60, 13, .18); }
  .hero-title { display: block; font-size: 40rpx; font-weight: 800; }
  .hero-desc { display: block; margin-top: 14rpx; color: rgba(255,255,255,.78); font-size: 24rpx; line-height: 1.6; max-width: 520rpx; }
  .hero-badge { padding: 10rpx 18rpx; border-radius: 999rpx; background: rgba(255,255,255,.16); color: #ffdf65; font-size: 24rpx; font-weight: 800; }
  .service-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20rpx; margin-top: 24rpx; }
  .service-card { padding: 30rpx 20rpx; border-radius: 26rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(112, 86, 22, .08); text-align: center; }
  .service-icon { width: 78rpx; height: 78rpx; line-height: 78rpx; margin: 0 auto 16rpx; border-radius: 28rpx; background: #f2ae1c; color: #fff; font-size: 36rpx; font-weight: 800; }
  .service-title { display: block; color: #2c281f; font-size: 30rpx; font-weight: 800; }
  .service-time { display: block; margin-top: 12rpx; color: #8f8065; font-size: 22rpx; line-height: 1.4; }
  .tips-card { margin-top: 24rpx; padding: 24rpx 28rpx; border-radius: 24rpx; background: #fff9e5; border: 2rpx solid #f1d488; }
  .tips-title { display: block; color: #7c5200; font-size: 26rpx; font-weight: 800; }
  .tips-text { display: block; margin-top: 10rpx; color: #6d624d; font-size: 24rpx; line-height: 1.6; }
  .faq-panel { margin-top: 26rpx; padding: 28rpx; border-radius: 26rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(112, 86, 22, .06); }
  .panel-title { color: #2c281f; font-size: 34rpx; font-weight: 800; margin-bottom: 18rpx; }
  .empty { padding: 46rpx 0; text-align: center; color: #9f9277; font-size: 26rpx; }
  .group-title { padding: 22rpx 0 10rpx; color: #9b6a00; font-size: 26rpx; font-weight: 800; }
  .faq-item { border-bottom: 2rpx solid #f2ead8; }
  .faq-item:last-child { border-bottom: none; }
  .question-row { min-height: 88rpx; display: flex; justify-content: space-between; align-items: center; color: #343027; font-size: 28rpx; }
  .arrow { color: #c7b47d; transform: rotate(0deg); transition: transform .2s; }
  .arrow.open { transform: rotate(90deg); }
  .answer { padding: 0 0 24rpx; color: #746b59; line-height: 1.7; font-size: 25rpx; }
</style>
