<template>
  <view class="container">
    <view class="bg-orb orb-a"></view>
    <view class="bg-orb orb-b"></view>
    <view class="home-entry" @click="goCustomerHome"><view class="back-icon"></view></view>
    <view class="header">
      <image v-if="brand.brandLogoUrl" class="logo" :src="brand.brandLogoUrl" mode="aspectFit" />
      <text v-if="brand.brandName" class="app-kicker">WELCOME</text>
      <text v-if="brand.brandName" class="app-name">{{ brand.brandName }}</text>
      <text class="app-desc">扫码投递、预约上门、环保金提现</text>
    </view>
    <view class="form">
      <view class="input-group">
        <text class="label">手机号</text>
        <input class="input" v-model="phone" type="text" placeholder="请输入手机号" maxlength="11" @input="onPhoneInput" />
      </view>
      <view class="input-group code-group">
        <text class="label">验证码</text>
        <view class="code-row">
          <input class="input code-input" v-model="smsCode" type="text" placeholder="请输入验证码" maxlength="4" @input="onCodeInput" />
          <button class="code-btn" :disabled="codeBtnDisabled" @click="sendSms">{{ codeBtnText }}</button>
        </view>
      </view>
      <button class="login-btn" :disabled="!canLogin || loading" @click="doLogin">{{ loading ? '登录中...' : '登录' }}</button>
      <view class="agreement" @click="agreed = !agreed">
        <view class="agreement-check" :class="{ checked: agreed }">{{ agreed ? '✓' : '' }}</view>
        <text>登录代表您已阅读并同意</text>
        <text class="link" @click.stop="openServiceAgreement">服务协议</text>
        <text>和</text>
        <text class="link" @click.stop="openPrivacyPolicy">隐私政策</text>
      </view>
    </view>
    <view class="rider-link" @click="goRiderLogin">
      <text>我是回收员</text>
    </view>
  </view>
</template>

<script setup>
  import { ref, computed } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const phone = ref('');
  const smsCode = ref('');
  const loading = ref(false);
  const agreed = ref(false);
  const brand = ref(getCachedBrandConfig());
  const codeBtnDisabled = ref(false);
  const codeBtnText = ref('获取验证码');
  let countdownTimer = null;

  const canLogin = computed(() => {
    return phone.value.length === 11 && smsCode.value.length >= 4;
  });

  function onPhoneInput() {
    phone.value = phone.value.replace(/\D/g, '');
  }

  function onCodeInput() {
    smsCode.value = smsCode.value.replace(/\D/g, '');
  }

  async function sendSms() {
    if (phone.value.length !== 11) {
      uni.showToast({ icon: 'none', title: '请输入正确的手机号' });
      return;
    }
    try {
      await customerApi.sendSms({ phone: phone.value });
      uni.showToast({ title: '验证码已发送' });
      codeBtnDisabled.value = true;
      let seconds = 60;
      codeBtnText.value = seconds + 's';
      countdownTimer = setInterval(() => {
        seconds--;
        codeBtnText.value = seconds + 's';
        if (seconds <= 0) {
          clearInterval(countdownTimer);
          codeBtnDisabled.value = false;
          codeBtnText.value = '重新获取';
        }
      }, 1000);
    } catch (e) {
      uni.showToast({ icon: 'none', title: '发送失败，请重试' });
    }
  }

  async function doLogin() {
    if (!canLogin.value) return;
    if (!agreed.value) {
      uni.showToast({ icon: 'none', title: '请先阅读并同意协议' });
      return;
    }
    loading.value = true;
    try {
      const res = await customerApi.login({ phone: phone.value, smsCode: smsCode.value });
      uni.removeStorageSync('worker_token');
      uni.removeStorageSync('worker_info');
      uni.setStorageSync('customer_token', res.data.token);
      uni.setStorageSync('customer_info', JSON.stringify(res.data));
      uni.showToast({ title: '登录成功' });
      setTimeout(() => {
        uni.switchTab({
          url: '/pages/customer/home',
          fail: () => uni.reLaunch({ url: '/pages/customer/home' }),
        });
      }, 500);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || e.message || '登录失败' });
    } finally {
      loading.value = false;
    }
  }

  function goRiderLogin() {
    uni.navigateTo({ url: '/pages/worker/login' });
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
    brand.value = await refreshBrandConfig();
  }

  onShow(loadBrandConfig);
</script>

<style>
  .container { position: relative; overflow: hidden; padding: 60rpx 40rpx; min-height: 100vh; background: linear-gradient(180deg, #f1fff7 0%, #fffaf0 100%); display: flex; flex-direction: column; align-items: center; box-sizing: border-box; }
  .bg-orb { position: absolute; border-radius: 50%; opacity: .5; }
  .orb-a { width: 300rpx; height: 300rpx; right: -110rpx; top: 80rpx; background: #b9f0d0; }
  .orb-b { width: 220rpx; height: 220rpx; left: -90rpx; top: 360rpx; background: #ffe7a4; }
  .home-entry { position: absolute; z-index: 2; left: 30rpx; top: calc(76rpx + env(safe-area-inset-top)); width: 72rpx; height: 72rpx; border-radius: 50%; background: rgba(255,255,255,.9); box-shadow: 0 12rpx 28rpx rgba(77, 111, 70, .14); display: flex; align-items: center; justify-content: center; }
  .back-icon { width: 20rpx; height: 20rpx; border-left: 5rpx solid #188e50; border-bottom: 5rpx solid #188e50; transform: rotate(45deg); margin-left: 8rpx; border-radius: 2rpx; }
  .header { position: relative; z-index: 1; text-align: center; margin-bottom: 58rpx; margin-top: 150rpx; }
  .logo { width: 154rpx; height: 154rpx; border-radius: 38rpx; box-shadow: 0 18rpx 42rpx rgba(28, 143, 80, .16); }
  .app-kicker { display: block; margin-top: 28rpx; font-size: 20rpx; letter-spacing: 4rpx; color: #55ad78; font-weight: 800; }
  .app-name { font-size: 44rpx; font-weight: 900; color: #15291d; margin-top: 8rpx; display: block; }
  .app-desc { display: block; margin-top: 12rpx; font-size: 24rpx; color: #738277; }
  .form { position: relative; z-index: 1; width: 100%; padding: 34rpx 28rpx 38rpx; border-radius: 32rpx; background: rgba(255,255,255,.94); box-shadow: 0 20rpx 48rpx rgba(77, 111, 70, .12); box-sizing: border-box; }
  .input-group { margin-bottom: 32rpx; }
  .label { font-size: 28rpx; color: #25332a; margin-bottom: 12rpx; display: block; font-weight: 800; }
  .input { height: 92rpx; border: 2rpx solid #e7f1e9; border-radius: 22rpx; padding: 0 24rpx; font-size: 30rpx; width: 100%; box-sizing: border-box; background: #f8fbf7; color: #1f2c24; }
  .code-group { margin-bottom: 16rpx; }
  .code-row { display: flex; gap: 20rpx; }
  .code-input { flex: 1; }
  .code-btn { width: 220rpx; height: 92rpx; background: #effff5; color: #18a95d; border-radius: 22rpx; font-size: 28rpx; line-height: 92rpx; text-align: center; border: 2rpx solid #c7efd5; flex-shrink: 0; font-weight: 800; }
  .code-btn[disabled] { opacity: 0.5; }
  .login-btn { width: 100%; height: 94rpx; background: linear-gradient(135deg, #18c879, #0fab60); color: #fff; border-radius: 999rpx; font-size: 32rpx; line-height: 94rpx; text-align: center; margin-top: 48rpx; border: none; font-weight: 900; box-shadow: 0 16rpx 32rpx rgba(24, 169, 93, .24); }
  .login-btn[disabled] { opacity: 0.4; }
  .agreement { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6rpx; margin-top: 32rpx; font-size: 24rpx; color: #8b9890; line-height: 34rpx; }
  .agreement-check { width: 28rpx; height: 28rpx; margin-right: 4rpx; border: 2rpx solid #bccbc3; border-radius: 50%; color: #fff; font-size: 20rpx; line-height: 28rpx; text-align: center; box-sizing: border-box; }
  .agreement-check.checked { border-color: #18c879; background: #18c879; }
  .agreement .link { color: #18a95d; font-weight: 800; }
  .rider-link { position: fixed; bottom: 80rpx; text-align: center; font-size: 28rpx; color: #188e50; font-weight: 800; }
</style>
