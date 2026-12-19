<template>
  <view class="container">
    <uni-nav-bar title="修改开箱密码" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="hero">
      <text class="eyebrow">密码安全</text>
      <text class="title">终端开箱密码</text>
      <text class="subtitle">修改后，回收机终端下次登录开箱时使用新密码校验</text>
    </view>
    <view class="form-card">
      <view class="input-group">
        <text class="label">原开箱密码</text>
        <view class="input-wrap"><input class="input" v-model="oldPassword" type="password" maxlength="20" placeholder="请输入原开箱密码" /></view>
      </view>
      <view class="input-group">
        <text class="label">新开箱密码</text>
        <view class="input-wrap"><input class="input" v-model="newPassword" type="password" maxlength="20" placeholder="请输入6-20位新密码" /></view>
      </view>
      <view class="input-group">
        <text class="label">确认新密码</text>
        <view class="input-wrap"><input class="input" v-model="confirmPassword" type="password" maxlength="20" placeholder="请再次输入新密码" /></view>
      </view>
      <view class="rule-box">
        <text>密码长度为6-20位，请妥善保管并同步告知现场操作人员。</text>
      </view>
      <button class="submit-btn" :disabled="loading" @click="submit">{{ loading ? '提交中...' : '确认修改' }}</button>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { workerApi } from './worker-api';

  const oldPassword = ref('');
  const newPassword = ref('');
  const confirmPassword = ref('');
  const loading = ref(false);

  function token() { return uni.getStorageSync('worker_token'); }

  async function submit() {
    if (!oldPassword.value || !newPassword.value) {
      uni.showToast({ icon: 'none', title: '请输入原密码和新密码' });
      return;
    }
    if (newPassword.value.length < 6 || newPassword.value.length > 20) {
      uni.showToast({ icon: 'none', title: '密码需为6-20位' });
      return;
    }
    if (newPassword.value !== confirmPassword.value) {
      uni.showToast({ icon: 'none', title: '两次密码不一致' });
      return;
    }
    loading.value = true;
    try {
      await workerApi.updateOpenPassword({ token: token(), oldPassword: oldPassword.value, newPassword: newPassword.value });
      uni.showToast({ title: '修改成功' });
      setTimeout(() => uni.navigateBack(), 500);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '修改失败' });
    } finally {
      loading.value = false;
    }
  }

  function goBack() { uni.navigateBack(); }
</script>

<style>
  .container { min-height: 100vh; padding: 0 24rpx 60rpx; background: linear-gradient(180deg, #fff7e8 0%, #f6f1e6 42%, #f8f6f0 100%); box-sizing: border-box; color: #29251d; }
  .hero { margin: 18rpx 0 24rpx; padding: 30rpx 30rpx 34rpx; border-radius: 24rpx; background: linear-gradient(135deg, #2d2a22 0%, #6a4d12 100%); box-shadow: 0 16rpx 34rpx rgba(92,70,21,.16); }
  .eyebrow { display: inline-block; padding: 7rpx 16rpx; border-radius: 999rpx; background: rgba(242,174,28,.18); color: #ffd879; font-size: 22rpx; font-weight: 800; }
  .title { display: block; margin-top: 22rpx; color: #fff; font-size: 42rpx; font-weight: 900; }
  .subtitle { display: block; margin-top: 12rpx; color: rgba(255,255,255,.76); font-size: 25rpx; line-height: 38rpx; }
  .form-card { background: #fff; border-radius: 24rpx; padding: 30rpx; box-shadow: 0 14rpx 30rpx rgba(92,70,21,.08); }
  .input-group { margin-bottom: 26rpx; }
  .label { display: block; margin-bottom: 12rpx; color: #5d5340; font-size: 26rpx; font-weight: 800; }
  .input-wrap { height: 84rpx; border-radius: 18rpx; background: #f8f4ed; border: 2rpx solid #f0e5cd; display: flex; align-items: center; }
  .input { width: 100%; height: 84rpx; box-sizing: border-box; padding: 0 24rpx; color: #2f2a20; font-size: 29rpx; }
  .rule-box { margin-top: 4rpx; padding: 18rpx 20rpx; border-radius: 16rpx; background: #fff8e8; color: #9b7520; font-size: 23rpx; line-height: 34rpx; }
  .submit-btn { width: 100%; height: 84rpx; margin-top: 30rpx; border-radius: 42rpx; background: #f2ae1c; color: #fff; font-size: 31rpx; line-height: 84rpx; font-weight: 800; box-shadow: 0 12rpx 22rpx rgba(242,174,28,.24); }
  .submit-btn[disabled] { opacity: .62; box-shadow: none; }
</style>
