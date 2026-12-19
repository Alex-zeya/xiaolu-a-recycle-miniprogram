<template>
  <view class="container">
    <view class="bg-orb orb-a"></view>
    <view class="bg-orb orb-b"></view>
    <view class="home-entry" @click="goCustomerHome"><view class="back-icon"></view></view>
    <view class="header">
      <text class="kicker">RIDER WORKBENCH</text>
      <text class="title">骑手登录</text>
      <text v-if="workerLoginTitle" class="subtitle">{{ workerLoginTitle }}</text>
    </view>
    <view class="form">
      <view class="input-group">
        <text class="label">手机号</text>
        <input class="input" v-model="phone" type="text" placeholder="请输入手机号" maxlength="11" />
      </view>
      <view class="input-group">
        <text class="label">密码</text>
        <input class="input" v-model="password" type="password" placeholder="请输入密码" />
      </view>
      <button class="login-btn" @click="doLogin" :disabled="loading">{{ loading ? '登录中...' : '登录' }}</button>
      <view class="login-tools">
        <text class="hint">骑手登录，非用户端</text>
        <text class="forgot" @click="goForgotPassword">忘记密码</text>
      </view>
      <view class="agreement" @click="agreed = !agreed">
        <view class="agreement-check" :class="{ checked: agreed }">{{ agreed ? '✓' : '' }}</view>
        <text>登录代表您已阅读并同意</text>
        <text class="agreement-link" @click.stop="openServiceAgreement">服务协议</text>
        <text>和</text>
        <text class="agreement-link" @click.stop="openPrivacyPolicy">隐私政策</text>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const phone = ref('');
  const password = ref('');
  const loading = ref(false);
  const agreed = ref(false);
  const workerLoginTitle = ref(getCachedBrandConfig().workerLoginTitle || getCachedBrandConfig().brandName || '');

  async function doLogin() {
    if (!phone.value || !password.value) {
      uni.showToast({ icon: 'none', title: '请输入手机号和密码' });
      return;
    }
    if (!agreed.value) {
      uni.showToast({ icon: 'none', title: '请先阅读并同意协议' });
      return;
    }
    loading.value = true;
    try {
      const res = await workerApi.login({ phone: phone.value, password: password.value });
      uni.removeStorageSync('customer_token');
      uni.removeStorageSync('customer_info');
      uni.setStorageSync('worker_token', res.data.token);
      uni.setStorageSync('worker_info', JSON.stringify(res.data));
      bindOpenId(res.data.token);
      uni.showToast({ title: '登录成功' });
      setTimeout(() => {
        uni.reLaunch({ url: res.data.maintenancePermission ? '/pages/worker/maintenance-home' : '/pages/worker/mine' });
      }, 500);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '登录失败' });
    } finally {
      loading.value = false;
    }
  }

  function bindOpenId(token) {
    // #ifdef MP-WEIXIN
    uni.login({
      provider: 'weixin',
      success: async (loginRes) => {
        if (!loginRes.code) return;
        try {
          await workerApi.bindWechatOpenId({ token, code: loginRes.code });
        } catch (e) {
          console.warn('bind worker openid failed', e);
        }
      },
    });
    // #endif
  }

  function goForgotPassword() {
    uni.navigateTo({ url: '/pages/worker/forgot-password' });
  }

  function goCustomerHome() {
    uni.switchTab({
      url: '/pages/customer/home',
      fail: () => uni.reLaunch({ url: '/pages/customer/home' }),
    });
  }

  function openServiceAgreement() {
    uni.navigateTo({ url: '/pages/customer/service-agreement' });
  }

  function openPrivacyPolicy() {
    uni.navigateTo({ url: '/pages/customer/privacy-policy' });
  }

  async function loadBrandConfig() {
    const config = await refreshBrandConfig();
    workerLoginTitle.value = config.workerLoginTitle || config.brandName || '';
  }

  onShow(loadBrandConfig);
</script>

<style>
  .container { position: relative; overflow: hidden; padding: 86rpx 40rpx 60rpx; min-height: 100vh; background: linear-gradient(180deg, #f1fff7 0%, #fff6df 100%); box-sizing: border-box; }
  .bg-orb { position: absolute; border-radius: 50%; opacity: .56; }
  .orb-a { width: 310rpx; height: 310rpx; right: -120rpx; top: 50rpx; background: #b9f0d0; }
  .orb-b { width: 230rpx; height: 230rpx; left: -90rpx; top: 340rpx; background: #ffe3a0; }
  .home-entry { position: absolute; z-index: 2; left: 30rpx; top: calc(76rpx + env(safe-area-inset-top)); width: 72rpx; height: 72rpx; border-radius: 50%; background: rgba(255,255,255,.9); box-shadow: 0 12rpx 28rpx rgba(77, 111, 70, .14); display: flex; align-items: center; justify-content: center; }
  .back-icon { width: 20rpx; height: 20rpx; border-left: 5rpx solid #188e50; border-bottom: 5rpx solid #188e50; transform: rotate(45deg); margin-left: 8rpx; border-radius: 2rpx; }
  .header { position: relative; z-index: 1; margin: 136rpx 0 70rpx; }
  .kicker { display: block; color: #55ad78; font-size: 20rpx; letter-spacing: 4rpx; font-weight: 900; }
  .title { display: block; margin-top: 10rpx; font-size: 54rpx; font-weight: 900; color: #15291d; }
  .subtitle { font-size: 28rpx; color: #748278; margin-top: 14rpx; display: block; }
  .form { position: relative; z-index: 1; background: rgba(255,255,255,.95); border-radius: 34rpx; padding: 38rpx 32rpx 34rpx; box-shadow: 0 20rpx 48rpx rgba(77, 111, 70, .12); }
  .input-group { margin-bottom: 32rpx; }
  .label { font-size: 28rpx; color: #25332a; margin-bottom: 12rpx; display: block; font-weight: 800; }
  .input { height: 92rpx; border: 2rpx solid #e7f1e9; border-radius: 22rpx; padding: 0 24rpx; font-size: 30rpx; width: 100%; box-sizing: border-box; background: #f8fbf7; color: #1f2c24; }
  .login-btn { width: 100%; height: 94rpx; background: linear-gradient(135deg, #1f2c24, #49633c); color: #fff; border-radius: 999rpx; font-size: 32rpx; line-height: 94rpx; text-align: center; margin-top: 42rpx; border: none; font-weight: 900; box-shadow: 0 16rpx 34rpx rgba(31, 44, 36, .22); }
  .login-btn[disabled] { opacity: 0.6; }
  .login-tools { display: flex; align-items: center; justify-content: space-between; margin-top: 24rpx; }
  .hint { font-size: 24rpx; color: #a0aaa2; }
  .forgot { font-size: 26rpx; color: #188e50; font-weight: 800; }
  .agreement { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6rpx; margin-top: 28rpx; color: #8b9890; font-size: 24rpx; line-height: 34rpx; }
  .agreement-check { width: 28rpx; height: 28rpx; margin-right: 4rpx; border: 2rpx solid #bccbc3; border-radius: 50%; color: #fff; font-size: 20rpx; line-height: 28rpx; text-align: center; box-sizing: border-box; }
  .agreement-check.checked { border-color: #188e50; background: #188e50; }
  .agreement-link { color: #188e50; font-weight: 800; }
</style>
