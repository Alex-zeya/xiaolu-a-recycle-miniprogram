<template>
  <view class="eco-page login">
    <eco-nav back @back="goCustomerHome" />
    <view class="welcome">
      <view class="badge"><eco-mascot /></view>
      <view class="greeting">
        <text>欢迎来到</text>
        <view class="brand">
          <text class="name">{{ APP_NAME }}</text>
        </view>
      </view>
    </view>
    <view class="form">
      <view class="input-group">
        <text class="label">手机号</text>
        <input class="input" v-model="phone" type="number" placeholder="请输入手机号" maxlength="11" @input="onPhoneInput" />
      </view>
      <view class="input-group code-group">
        <text class="label">验证码</text>
        <view class="code-row">
          <input class="input code-input" v-model="smsCode" type="number" placeholder="请输入验证码" maxlength="4" @input="onCodeInput" />
          <button class="code-btn" :disabled="codeBtnDisabled" @click="sendSms">{{ codeBtnText }}</button>
        </view>
      </view>
      <button class="eco-primary login-btn" :disabled="!canLogin || loading" @click="doLogin">{{ loading ? '登录中...' : '登录' }}</button>
      <view class="agreement" @click="agreed = !agreed">
        <view class="agreement-check" :class="{ checked: agreed }">{{ agreed ? '✓' : '' }}</view>
        <text>我已阅读并同意</text>
        <text class="link" @click.stop="openServiceAgreement">《服务协议》</text>
        <text>和</text>
        <text class="link" @click.stop="openPrivacyPolicy">《隐私政策》</text>
      </view>
    </view>
    <view class="rider-link" @click="goRiderLogin"><image src="/static/images/eco/van.png" class="van" mode="aspectFit" />
      <text>我是回收员</text><view class="eco-chevron" />
    </view>
  </view>
</template>

<script>
  export default { name: 'CustomerLogin' };
</script>

<script setup>
  /* global uni */
  import EcoMascot from '@/components/eco-mascot/index.vue';
  import EcoNav from '@/components/eco-nav/index.vue';
  import { ref, computed } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { APP_NAME, refreshBrandConfig } from '@/lib/brand-config';

  const phone = ref('');
  const smsCode = ref('');
  const loading = ref(false);
  const agreed = ref(false);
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


  onShow(refreshBrandConfig);
</script>

<style scoped>
  .login { background: linear-gradient(160deg,#c0e8ff, #ebf8ff 500rpx, #fff 780rpx); padding-bottom: 48rpx; }
  .welcome { display: flex; align-items: center; padding: 28rpx 48rpx 56rpx; gap: 34rpx; }
  .badge { position: relative; flex-shrink: 0; width: 244rpx; height: 236rpx; }
  .greeting { flex: 1; min-width: 0; font-size: 32rpx; color: #46617c; }
  .brand { margin-top: 10rpx; }
  .name { font-size: 54rpx; font-weight: 750; line-height: 1.25; color: #104578; overflow-wrap: anywhere; }
  .van { width: 58rpx; height: 58rpx; margin-right: 14rpx; }
  .form { position: relative; border-radius: 56rpx 56rpx 0 0; background: white; padding: 56rpx 40rpx 0; }
  .input-group { margin-bottom: 30rpx; }
  .label { font-weight: 600; font-size: 30rpx; }
  .input, .code-row { height: 100rpx; background: #f3f7fb; border-radius: 24rpx; margin-top: 14rpx; padding: 0 26rpx; font-size: 30rpx; }
  .code-row { display: flex; align-items: center; }
  .code-input { padding: 0; min-width: 0; flex: 1; margin: 0; }
  .code-btn { background: transparent; font-size: 27rpx; padding: 0 0 0 22rpx; line-height: 1.6; color: var(--eco-accent); border-left: 2rpx solid #cee1f1; border-radius: 0; font-weight: 600; }
  .code-btn[disabled] { color: var(--eco-muted); }
  .login-btn { margin-top: 50rpx; }
  .agreement, .rider-link { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; }
  .agreement { font-size: 24rpx; color: var(--eco-muted); padding: 28rpx 0; }
  .agreement-check { width: 30rpx; height: 30rpx; text-align: center; line-height: 30rpx; border-radius: 50%; border: 1px solid #90abc1; margin-right: 8rpx; }
  .checked { color: white; background: var(--eco-accent); border-color: var(--eco-accent); }
  .link, .rider-link { color: var(--eco-accent); }
  .rider-link { margin-top: 12rpx; padding: 20rpx; font-weight: 600; }
</style>
