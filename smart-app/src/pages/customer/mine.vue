<template>
  <view class="eco-page mine">
    <eco-nav title="我的" />
    <view class="wrap">
      <view class="user eco-press" @click="goPersonalInfo">
        <image v-if="userInfo.headImageUrl" class="portrait" :src="userInfo.headImageUrl" mode="aspectFill" />
        <view v-else class="portrait"><eco-mascot portrait /></view>
        <view class="identity">
          <text class="nickname">{{ isLoggedIn ? (userInfo.nickName || '回收达人') : '点击登录' }}</text>
          <view class="edit">{{ isLoggedIn ? '编辑个人资料' : '登录查看回收记录' }}<view class="eco-chevron" /></view>
        </view>
      </view>
      <view class="balance eco-press" @click="goEnvGold">
        <view class="balance-heading">环保金余额（元）</view>
        <text class="figure">{{ isLoggedIn ? packetAmount : '—' }}</text>
        <image src="/static/images/eco/snow-wallet.png" class="art" mode="aspectFit" />
        <view class="withdraw">{{ isLoggedIn ? '兑换提现' : '去登录' }}<view class="eco-chevron" /></view>
      </view>
      <view class="note"><image src="/static/images/eco/leaf.png" class="leaf" />回收员取货并审核后，环保金将到账</view>
      <view class="shortcuts">
        <view v-for="item in links" :key="item.icon" class="entry eco-press" @click="openEntry(item.icon)">
          <view class="tile" :class="item.icon"><image :src="item.iconPath" class="symbol" /></view>
          <text>{{ item.title }}</text>
        </view>
      </view>
      <view class="eco-card group">
        <view v-for="item in tools" :key="item.icon" class="entry eco-press" @click="openEntry(item.icon)">
          <image :src="item.iconPath" class="symbol" />
          <text>{{ item.title }}</text>
          <view class="eco-chevron" />
        </view>
      </view>
    </view>
  </view>
</template>

<script>
  export default { name: 'CustomerMine' };
</script>

<script setup>
  /* global uni */
  import EcoMascot from '@/components/eco-mascot/index.vue';
  import EcoNav from '@/components/eco-nav/index.vue';
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const isLoggedIn = ref(false);
  const userInfo = ref({});
  function entry(title, icon) {
    return { title, icon, iconPath: '/static/images/eco/' + icon + '.png' };
  }
  const links = [entry('环保金明细', 'wallet'), entry('个人信息', 'profile'), entry('取件地址', 'pin')];
  const tools = [entry('帮助中心', 'help'), entry('意见反馈', 'feedback'), entry('系统设置', 'settings')];
  function openEntry(icon) {
    const handlers = {
      wallet: () => checkLogin(() => uni.navigateTo({ url: '/pages/customer/env-gold-detail' })),
      profile: goPersonalInfo, pin: goMyAddress, help: goHelp, feedback: goFeedback, settings: goSettings,
    };
    handlers[icon]();
  }
  const packetAmount = ref('—');

  onShow(() => {
    const token = uni.getStorageSync('customer_token');
    isLoggedIn.value = !!token;
    if (token) {
      loadUserInfo();
      loadBalance();
    } else {
      userInfo.value = {};
      packetAmount.value = '—';
    }
  });

  async function loadUserInfo() {
    const token = uni.getStorageSync('customer_token');
    if (!token) return;
    try {
      const res = await customerApi.profile({ token });
      if (token !== uni.getStorageSync('customer_token')) return;
      userInfo.value = res.data || {};
      uni.setStorageSync('customer_info', JSON.stringify({
        customerId: userInfo.value.customerId,
        phone: userInfo.value.phone,
        nickName: userInfo.value.nickName,
        headImageUrl: userInfo.value.headImageUrl,
      }));
    } catch (e) {
      try {
        const info = uni.getStorageSync('customer_info');
        if (info) userInfo.value = JSON.parse(info);
      } catch (error) {
        console.error(error);
      }
    }
  }

  async function loadBalance() {
    const token = uni.getStorageSync('customer_token');
    if (!token) return;
    try {
      const res = await customerApi.envGold({ token, pageNum: 1, pageSize: 1 });
      if (token !== uni.getStorageSync('customer_token')) return;
      packetAmount.value = Number(res.data.packetAmount || 0).toFixed(2);
    } catch (e) {
      console.error(e);
    }
  }

  function goEnvGold() { checkLogin(() => uni.navigateTo({ url: '/pages/customer/env-gold' })); }
  function goPersonalInfo() { checkLogin(() => uni.navigateTo({ url: '/pages/customer/personal-info' })); }
  function goMyAddress() { checkLogin(() => uni.navigateTo({ url: '/pages/customer/address-manage' })); }
  function goFeedback() { checkLogin(() => uni.navigateTo({ url: '/pages/support/feedback/feedback-form' })); }
  function goHelp() { uni.navigateTo({ url: '/pages/customer/help-center' }); }
  function goSettings() { checkLogin(() => uni.navigateTo({ url: '/pages/customer/settings' })); }

  function checkLogin(cb) {
    const token = uni.getStorageSync('customer_token');
    if (!token) {
      uni.navigateTo({ url: '/pages/customer/login' });
      return;
    }
    cb();
  }
</script>

<style scoped>
  .mine { background: linear-gradient(176deg,#c1e7ff,#e3f4ff 364rpx,#f3f7fb 750rpx); }
  .wrap { padding: 12rpx var(--eco-gutter) 48rpx; }
  .user { display: flex; flex-direction: column; align-items: center; margin: 0 0 38rpx; }
  .portrait { position: relative; overflow: hidden; width: 160rpx; height: 160rpx; border: 8rpx solid #fff; border-radius: 50%; box-shadow: 0 10rpx 32rpx rgba(31,111,175,.12); }
  .identity { max-width: 100%; text-align: center; }
  .nickname { display: block; font-weight: 700; font-size: 42rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin: 14rpx 0 4rpx; }
  .edit { display: flex; align-items: center; justify-content: center; color: #456581; font-size: 25rpx; }
  .balance { position: relative; overflow: hidden; padding: 32rpx 36rpx; border-radius: 36rpx; background: #114f91; color: white; }
  .balance::before, .balance::after { content: ''; position: absolute; width: 472rpx; height: 472rpx; border-radius: 50%; top: -100rpx; right: -130rpx; background: #1865ac; }
  .balance::after { right: -188rpx; top: -86rpx; background: #2179c6; }
  .balance-heading { font-size: 26rpx; color: #d9f2ff; }
  .figure { position: relative; z-index: 1; display: block; font-size: 68rpx; font-weight: 700; line-height: 1.36; max-width: 62%; overflow-wrap: anywhere; }
  .art { z-index: 1; position: absolute; right: 26rpx; top: 50%; width: 234rpx; height: 224rpx; transform: translateY(-50%); }
  .withdraw { display: inline-flex; align-items: center; padding: 12rpx 24rpx 12rpx 28rpx; border-radius: 44rpx; background: #ffe783; font-size: 26rpx; font-weight: 650; color: #193a59; margin-top: 14rpx; }
  .note { display: flex; align-items: center; justify-content: center; padding: 20rpx 0 30rpx; color: #49657b; font-size: 24rpx; }
  .leaf { width: 30rpx; height: 30rpx; margin-right: 10rpx; }
  .shortcuts { display: flex; padding: 28rpx 0; background: white; border-radius: 30rpx; }
  .entry { display: flex; align-items: center; gap: 24rpx; min-height: 110rpx; font-size: 30rpx; font-weight: 500; }
  .shortcuts .entry { flex: 1; flex-direction: column; gap: 12rpx; font-size: 26rpx; }
  .tile { display: flex; align-items: center; justify-content: center; width: 88rpx; height: 88rpx; background: #fff2c9; border-radius: 32rpx; }
  .profile { background: #e2f7ef; }
  .pin { background: #e6f3fc; }
  .group { margin-top: 22rpx; padding: 0 30rpx; }
  .group .entry + .entry { border-top: 1px solid var(--eco-line); }
  .symbol { width: 44rpx; height: 44rpx; }
  .entry .eco-chevron { margin-left: auto; color: #96afc5; }
</style>
