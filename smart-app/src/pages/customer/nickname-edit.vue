<template>
  <view class="page">
    <view class="form-card">
      <input v-model="nickName" maxlength="16" placeholder="请输入昵称" focus />
      <text class="count">{{ nickName.length }}/16</text>
    </view>
    <button class="save-btn" :disabled="!canSave" @click="save">保存</button>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const nickName = ref('');
  const canSave = computed(() => nickName.value.trim().length > 0 && nickName.value.trim().length <= 16);

  onLoad((options) => {
    nickName.value = decodeURIComponent(options.nickName || '');
  });

  async function save() {
    if (!canSave.value) {
      uni.showToast({ icon: 'none', title: '昵称需为1-16个字符' });
      return;
    }
    await customerApi.profileUpdate({ token: uni.getStorageSync('customer_token'), nickName: nickName.value.trim() });
    uni.showToast({ title: '已保存' });
    setTimeout(() => uni.navigateBack(), 500);
  }
</script>

<style>
  .page { min-height: 100vh; background: #f6f6f6; padding: 28rpx; }
  .form-card { background: #fff; border-radius: 18rpx; padding: 24rpx 26rpx; display: flex; align-items: center; }
  input { flex: 1; height: 76rpx; font-size: 30rpx; color: #222; }
  .count { color: #aaa; font-size: 24rpx; }
  .save-btn { margin-top: 40rpx; background: #07c160; color: #fff; border-radius: 44rpx; }
  .save-btn[disabled] { opacity: .45; }
</style>
