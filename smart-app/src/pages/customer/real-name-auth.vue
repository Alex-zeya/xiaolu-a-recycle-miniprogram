<template>
  <view class="page">
    <view class="status-card" :class="{ authed: info.authStatus === 1 }">
      <text class="status-title">{{ info.authStatusName || '去认证' }}</text>
      <text class="status-desc">{{ info.authStatus === 1 ? '实名信息已用于环保金兑换和账户安全校验' : '完成实名后才可进行环保金兑换' }}</text>
    </view>

    <view class="form-card">
      <view class="field">
        <text class="label">姓名</text>
        <input v-model="realName" class="input" :disabled="info.authStatus === 1" placeholder="请输入身份证姓名" />
      </view>
      <view class="field">
        <text class="label">身份证号</text>
        <input v-model="idNo" class="input" :disabled="info.authStatus === 1" maxlength="18" placeholder="请输入身份证号码" />
      </view>
      <text v-if="info.authStatus === 1" class="hint">姓名：{{ info.realName || '-' }}　身份证：{{ info.idNo || '-' }}</text>
      <text v-else class="hint">请使用本人真实信息，提交后将立即用于账户校验。</text>
    </view>

    <button v-if="info.authStatus !== 1" class="submit-btn" :class="{ enabled: canSubmit }" :disabled="!canSubmit" @click="submit">提交认证</button>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const info = ref({});
  const realName = ref('');
  const idNo = ref('');
  const canSubmit = computed(() => realName.value.trim().length >= 2 && /(^\d{15}$)|(^\d{17}[0-9Xx]$)/.test(idNo.value.trim()));

  function token() { return uni.getStorageSync('customer_token'); }

  async function loadInfo() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/customer/login' });
      return;
    }
    const res = await customerApi.realNameInfo({ token: token() });
    info.value = res.data || {};
  }

  async function submit() {
    if (!canSubmit.value) return;
    try {
      const res = await customerApi.realNameSubmit({ token: token(), realName: realName.value.trim(), idNo: idNo.value.trim() });
      info.value = res.data || info.value;
      realName.value = '';
      idNo.value = '';
      uni.showToast({ title: '认证成功' });
    } catch (e) {
      uni.showToast({ icon: 'none', title: e?.message || '认证失败' });
    }
  }

  onShow(loadInfo);
</script>

<style>
  .page { min-height: 100vh; padding: 28rpx; box-sizing: border-box; background: linear-gradient(180deg, #eef8f4 0%, #f8f2e4 100%); }
  .status-card { padding: 34rpx; border-radius: 28rpx; background: linear-gradient(135deg, #203a34, #28725e); color: #fff; box-shadow: 0 18rpx 40rpx rgba(34, 91, 74, .18); }
  .status-card.authed { background: linear-gradient(135deg, #0f6b51, #efb22f); }
  .status-title { display: block; font-size: 40rpx; font-weight: 900; }
  .status-desc { display: block; margin-top: 14rpx; color: rgba(255,255,255,.78); font-size: 25rpx; }
  .form-card { margin-top: 28rpx; padding: 4rpx 28rpx 28rpx; border-radius: 24rpx; background: rgba(255,255,255,.95); box-shadow: 0 12rpx 28rpx rgba(76, 70, 50, .08); }
  .field { min-height: 108rpx; border-bottom: 2rpx solid #f1eee5; display: flex; align-items: center; gap: 24rpx; }
  .field:last-of-type { border-bottom: none; }
  .label { width: 150rpx; color: #26261f; font-size: 29rpx; font-weight: 800; }
  .input { flex: 1; color: #2c2b25; font-size: 29rpx; }
  .hint { display: block; margin-top: 18rpx; color: #8f846e; font-size: 24rpx; line-height: 1.6; }
  .submit-btn { margin-top: 48rpx; height: 92rpx; line-height: 92rpx; border-radius: 999rpx; background: #d8d2c5; color: #fff; font-size: 31rpx; font-weight: 900; }
  .submit-btn.enabled { background: linear-gradient(135deg, #ffc845, #e58a16); box-shadow: 0 14rpx 28rpx rgba(214, 142, 0, .25); }
</style>
