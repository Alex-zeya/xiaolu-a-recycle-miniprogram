<template>
  <view class="container">
    <uni-nav-bar title="忘记密码" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="header">
      <text class="title">重置骑手密码</text>
      <text class="subtitle">验证手机号后设置新密码</text>
    </view>
    <view class="form">
      <view class="input-group">
        <text class="label">手机号</text>
        <input class="input" v-model="phone" type="text" maxlength="11" placeholder="请输入骑手手机号" />
      </view>
      <view class="input-group">
        <text class="label">验证码</text>
        <view class="sms-row">
          <input class="input sms-input" v-model="smsCode" type="number" maxlength="4" placeholder="请输入验证码" />
          <button class="sms-btn" :disabled="smsLoading || countdown > 0" @click="sendSms">{{ countdown > 0 ? `${countdown}s` : '获取验证码' }}</button>
        </view>
      </view>
      <view class="input-group">
        <text class="label">新密码</text>
        <input class="input" v-model="password" type="password" maxlength="20" placeholder="请输入6-20位新密码" />
      </view>
      <view class="input-group">
        <text class="label">确认密码</text>
        <input class="input" v-model="confirmPassword" type="password" maxlength="20" placeholder="请再次输入新密码" />
      </view>
      <button class="submit-btn" :disabled="loading" @click="submit">{{ loading ? '提交中...' : '确认重置' }}</button>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { workerApi } from './worker-api';

  const phone = ref('');
  const smsCode = ref('');
  const password = ref('');
  const confirmPassword = ref('');
  const loading = ref(false);
  const smsLoading = ref(false);
  const countdown = ref(0);
  let timer = null;

  function validPhone() {
    if (!/^1\d{10}$/.test(phone.value)) {
      uni.showToast({ icon: 'none', title: '请输入正确手机号' });
      return false;
    }
    return true;
  }

  function startCountdown() {
    countdown.value = 60;
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) clearInterval(timer);
    }, 1000);
  }

  async function sendSms() {
    if (!validPhone()) return;
    smsLoading.value = true;
    try {
      await workerApi.sendPasswordResetSms({ phone: phone.value });
      uni.showToast({ title: '验证码已发送' });
      startCountdown();
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '发送失败' });
    } finally {
      smsLoading.value = false;
    }
  }

  async function submit() {
    if (!validPhone()) return;
    if (!smsCode.value) {
      uni.showToast({ icon: 'none', title: '请输入验证码' });
      return;
    }
    if (password.value.length < 6 || password.value.length > 20) {
      uni.showToast({ icon: 'none', title: '密码需为6-20位' });
      return;
    }
    if (password.value !== confirmPassword.value) {
      uni.showToast({ icon: 'none', title: '两次密码不一致' });
      return;
    }
    loading.value = true;
    try {
      await workerApi.resetPassword({ phone: phone.value, smsCode: smsCode.value, password: password.value });
      uni.showToast({ title: '重置成功' });
      setTimeout(() => uni.redirectTo({ url: '/pages/worker/login' }), 500);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '重置失败' });
    } finally {
      loading.value = false;
    }
  }

  function goBack() { uni.navigateBack(); }
</script>

<style>
  .container { min-height: 100vh; padding: 0 40rpx 60rpx; background: #f5f5f5; box-sizing: border-box; }
  .form { margin-top: 24rpx; }
  .header { margin-bottom: 42rpx; }
  .title { display: block; font-size: 46rpx; font-weight: bold; color: #333; }
  .subtitle { display: block; margin-top: 12rpx; color: #999; font-size: 27rpx; }
  .form { background: #fff; border-radius: 18rpx; padding: 40rpx; }
  .input-group { margin-bottom: 32rpx; }
  .label { display: block; margin-bottom: 12rpx; color: #666; font-size: 28rpx; }
  .input { width: 100%; height: 88rpx; box-sizing: border-box; padding: 0 24rpx; border: 2rpx solid #eee; border-radius: 8rpx; font-size: 30rpx; }
  .sms-row { display: flex; gap: 16rpx; }
  .sms-input { flex: 1; }
  .sms-btn { width: 210rpx; height: 88rpx; line-height: 88rpx; padding: 0; border-radius: 8rpx; background: #effaf4; color: #07c160; font-size: 26rpx; }
  .sms-btn[disabled] { color: #aaa; background: #f0f0f0; }
  .submit-btn { width: 100%; height: 88rpx; margin-top: 24rpx; border-radius: 8rpx; background: #07c160; color: #fff; font-size: 32rpx; line-height: 88rpx; }
  .submit-btn[disabled] { opacity: .6; }
</style>
