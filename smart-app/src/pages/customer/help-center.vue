<template>
  <view class="eco-page page">
    <view class="service-grid">
      <view class="service-card" @click="callService">
        <image class="service-icon" src="/static/images/eco/hotline.png" mode="aspectFit" />
        <text class="service-title">电话客服</text>
        <text class="service-time">{{ serviceTime }}</text>
      </view>
      <view class="service-card" @click="onlineService">
        <image class="service-icon" src="/static/images/eco/snow-support.png" mode="aspectFit" />
        <text class="service-title">在线客服</text>
        <text class="service-time">{{ serviceTime }}</text>
      </view>
    </view>

    <view class="faq-panel">
      <view class="faq-title">常见问题</view>
      <text v-if="!faqGroups.length" class="eco-empty">暂无常见问题</text>
      <view v-for="group in faqGroups" :key="group.category" class="faq-group">
        <view class="group-title">{{ group.category }}</view>
        <view v-for="item in group.items" :key="item.helpDocId || item.question" class="faq-item" @click="toggle(item)">
          <view class="question-row">
            <text>{{ item.question }}</text>
            <view class="arrow eco-chevron" :class="{ open: opened[item.question] }" />
          </view>
          <view v-if="opened[item.question]" class="answer">{{ item.answer }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
  /* global uni */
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

<style scoped>
  .page { padding: 22rpx 30rpx 60rpx; background: linear-gradient(#e7f6fc,#fff 360rpx); }
  .service-grid { display: flex; gap: 20rpx; }
  .service-card { flex: 1; min-width: 0; background: linear-gradient(140deg,#dcfbef,#bff0e0); padding: 20rpx 12rpx 32rpx; border-radius: 30rpx; text-align: center; }
  .service-card:last-child { background: linear-gradient(145deg,#deefff,#bfdfff); }
  .service-icon { display: block; margin: 0 auto 12rpx; width: 172rpx; height: 152rpx; }
  .service-title { display: block; font-size: 32rpx; font-weight: 650; }
  .service-time { display: block; margin-top: 6rpx; color: #395975; font-size: 24rpx; }
  .faq-panel { margin: 54rpx 4rpx 0; }
  .faq-title { font-size: 40rpx; font-weight: 700; }
  .group-title { margin: 40rpx 0 10rpx; padding-left: 16rpx; border-left: 8rpx solid #ffa752; line-height: 1.12; color: var(--eco-accent); font-size: 28rpx; font-weight: 650; }
  .faq-item { border-bottom: 1px solid var(--eco-line); }
  .question-row { min-height: 104rpx; display: flex; justify-content: space-between; align-items: center; font-size: 29rpx; }
  .arrow { color: #66877c; transform: rotate(135deg); margin: 0 12rpx 8rpx 24rpx; transition: transform .2s; }
  .arrow.open { transform: rotate(-45deg); }
  .answer { padding: 4rpx 10rpx 28rpx 0; color: var(--eco-body); line-height: 1.75; font-size: 27rpx; }
</style>
