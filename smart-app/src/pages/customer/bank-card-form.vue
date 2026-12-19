<template>
  <view class="page">
    <view class="form-card">
      <view class="field"><text class="label">开户银行</text><input v-model="bankName" class="input" placeholder="如：中国工商银行" /></view>
      <view class="field"><text class="label">银行卡号</text><input v-model="cardNo" class="input" type="number" maxlength="30" placeholder="请输入本人银行卡号" /></view>
      <view class="field"><text class="label">预留手机号</text><input v-model="reservedPhone" class="input" type="number" maxlength="11" placeholder="请输入银行预留手机号" /></view>
      <text class="hint">银行卡持卡人需与实名认证姓名一致。</text>
    </view>
    <button class="submit-btn" :class="{ enabled: canSubmit }" :disabled="!canSubmit" @click="submit">确认绑定</button>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const bankName = ref('');
  const cardNo = ref('');
  const reservedPhone = ref('');
  const canSubmit = computed(() => bankName.value.trim() && /^\d{12,30}$/.test(cardNo.value.trim()) && /^1[3-9]\d{9}$/.test(reservedPhone.value.trim()));
  function token() { return uni.getStorageSync('customer_token'); }

  async function submit() {
    if (!canSubmit.value) return;
    try {
      await customerApi.bankCardBind({ token: token(), bankName: bankName.value.trim(), cardNo: cardNo.value.trim(), reservedPhone: reservedPhone.value.trim() });
      uni.showToast({ title: '绑定成功' });
      setTimeout(() => uni.navigateBack(), 500);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e?.message || '绑定失败' });
    }
  }
</script>

<style>
  .page { min-height: 100vh; padding: 28rpx; box-sizing: border-box; background: linear-gradient(180deg, #eef8f4 0%, #f8f2e4 100%); }
  .form-card { padding: 4rpx 28rpx 28rpx; border-radius: 24rpx; background: rgba(255,255,255,.95); box-shadow: 0 12rpx 28rpx rgba(76, 70, 50, .08); }
  .field { min-height: 108rpx; border-bottom: 2rpx solid #f1eee5; display: flex; align-items: center; gap: 24rpx; }
  .field:last-of-type { border-bottom: none; }
  .label { width: 170rpx; color: #26261f; font-size: 29rpx; font-weight: 800; }
  .input { flex: 1; color: #2c2b25; font-size: 29rpx; }
  .hint { display: block; margin-top: 18rpx; color: #8f846e; font-size: 24rpx; line-height: 1.6; }
  .submit-btn { margin-top: 48rpx; height: 92rpx; line-height: 92rpx; border-radius: 999rpx; background: #d8d2c5; color: #fff; font-size: 31rpx; font-weight: 900; }
  .submit-btn.enabled { background: linear-gradient(135deg, #ffc845, #e58a16); box-shadow: 0 14rpx 28rpx rgba(214, 142, 0, .25); }
</style>
