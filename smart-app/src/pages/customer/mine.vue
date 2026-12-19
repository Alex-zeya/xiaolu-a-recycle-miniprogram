<template>
  <view class="container">
    <view class="user-card">
      <view class="user-glow"></view>
      <view class="top-bar">
        <text class="page-kicker">PROFILE</text>
      </view>
      <view class="avatar">
        <image v-if="userInfo.headImageUrl" class="avatar-img" :src="userInfo.headImageUrl" mode="aspectFill" />
        <text v-else class="avatar-placeholder">{{ avatarText }}</text>
      </view>
      <view class="user-info">
        <text class="user-name">{{ userInfo.nickName || '未登录' }}</text>
      </view>
    </view>

    <view class="asset-card" @click="goEnvGold">
      <view class="asset-item">
        <text class="asset-value">¥{{ packetAmount }}</text>
        <text class="asset-label">环保金余额</text>
      </view>
      <view class="asset-divider"></view>
      <view class="asset-item align-right">
        <text class="asset-value green">{{ isLoggedIn ? '已登录' : '未登录' }}</text>
        <text class="asset-label">账户状态 ></text>
      </view>
    </view>

    <view class="notice-bar">
      <text class="notice-dot"></text>
      <text>投递后需回收员取货，环保金审核后到账</text>
    </view>

    <view class="menu-list">
      <view class="menu-item" @click="goEnvGold">
        <view class="menu-left"><text class="menu-icon">¥</text><text>环保金</text></view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goPersonalInfo">
        <view class="menu-left"><text class="menu-icon">ID</text><text>个人信息</text></view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goMyAddress">
        <view class="menu-left"><text class="menu-icon">A</text><text>我的地址</text></view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goFeedback">
        <view class="menu-left"><text class="menu-icon">F</text><text>意见反馈</text></view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goHelp">
        <view class="menu-left"><text class="menu-icon">?</text><text>帮助中心</text></view>
        <text class="menu-arrow">></text>
      </view>
      <view class="menu-item" @click="goSettings">
        <view class="menu-left"><text class="menu-icon">S</text><text>系统设置</text></view>
        <text class="menu-arrow">></text>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const isLoggedIn = ref(false);
  const userInfo = ref({});
  const avatarText = computed(() => (userInfo.value.nickName || userInfo.value.phone || '我').slice(0, 1));
  const packetAmount = ref('0.00');

  onShow(() => {
    const token = uni.getStorageSync('customer_token');
    isLoggedIn.value = !!token;
    if (token) {
      loadUserInfo();
      loadBalance();
    }
  });

  async function loadUserInfo() {
    const token = uni.getStorageSync('customer_token');
    if (!token) return;
    try {
      const res = await customerApi.profile({ token });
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
      packetAmount.value = res.data.packetAmount || '0.00';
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

<style>
  .container { min-height: 100vh; background: linear-gradient(180deg, #f1fff7 0%, #f5f6f2 46%, #f7f7f7 100%); padding-bottom: 120rpx; color: #1f2c24; }
  .user-card { position: relative; overflow: hidden; background: linear-gradient(135deg, #e6f6ff 0%, #e7ffe4 58%, #fff6d8 100%); padding: 72rpx 36rpx 80rpx; display: flex; align-items: center; border-radius: 0 0 42rpx 42rpx; }
  .user-glow { position: absolute; right: -68rpx; top: 14rpx; width: 230rpx; height: 230rpx; border-radius: 50%; background: rgba(24, 200, 121, .24); }
  .top-bar { position: absolute; left: 36rpx; right: 36rpx; top: 30rpx; display: flex; justify-content: flex-start; align-items: center; }
  .page-kicker { font-size: 20rpx; letter-spacing: 4rpx; color: #52aa75; font-weight: 800; }
  .avatar { position: relative; z-index: 1; width: 120rpx; height: 120rpx; border-radius: 50%; overflow: hidden; margin-right: 24rpx; border: 6rpx solid #fff; box-shadow: 0 12rpx 28rpx rgba(45, 113, 70, .18); }
  .avatar-img { width: 100%; height: 100%; }
  .avatar-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #f2ae1c; color: #fff; font-size: 48rpx; font-weight: 900; }
  .user-info { position: relative; z-index: 1; display: flex; flex-direction: column; }
  .user-name { font-size: 38rpx; color: #15291d; font-weight: 900; }
  .asset-card { position: relative; margin: -46rpx 32rpx 24rpx; padding: 28rpx 32rpx; border-radius: 30rpx; background: #fff; display: flex; align-items: center; box-shadow: 0 18rpx 42rpx rgba(62, 112, 73, .12); }
  .asset-item { flex: 1; display: flex; flex-direction: column; }
  .align-right { text-align: right; align-items: flex-end; }
  .asset-value { font-size: 38rpx; color: #1f2c24; font-weight: 900; }
  .asset-value.green { color: #18a95d; font-size: 30rpx; }
  .asset-label { margin-top: 8rpx; font-size: 24rpx; color: #89968e; }
  .asset-divider { width: 2rpx; height: 54rpx; margin: 0 28rpx; background: #e8f2ea; }
  .notice-bar { display: flex; align-items: center; background: #fff9e9; margin: 0 32rpx 24rpx; padding: 18rpx 24rpx; border-radius: 24rpx; font-size: 24rpx; color: #8d6510; }
  .notice-dot { width: 12rpx; height: 12rpx; border-radius: 50%; background: #f6b431; margin-right: 12rpx; }
  .menu-list { background: #fff; margin: 0 32rpx; border-radius: 30rpx; overflow: hidden; box-shadow: 0 12rpx 34rpx rgba(74, 90, 68, .08); }
  .menu-item { display: flex; justify-content: space-between; align-items: center; padding: 28rpx 28rpx; border-bottom: 2rpx solid #eef4ef; font-size: 28rpx; color: #26342b; font-weight: 700; }
  .menu-item:last-child { border-bottom: none; }
  .menu-left { display: flex; align-items: center; }
  .menu-icon { width: 54rpx; height: 54rpx; line-height: 54rpx; margin-right: 18rpx; border-radius: 18rpx; background: #f2fbf5; color: #18a95d; font-size: 22rpx; text-align: center; font-weight: 900; }
  .menu-arrow { font-size: 28rpx; color: #b7c5bb; }
</style>
