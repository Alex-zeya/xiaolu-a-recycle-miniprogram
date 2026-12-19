<template>
  <view class="eco-page page">
    <view class="form-card">
      <image class="edit" src="/static/images/eco/edit.png" />
      <input v-model="nickName" maxlength="16" placeholder="请输入昵称" focus />
      <text class="count">{{ nickName.length }}/16</text>
    </view>
    <button class="save-btn eco-primary" :disabled="!canSave" @click="save">保存</button>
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

<style scoped>
  .page { background: white; padding: 54rpx 38rpx; }
  .form-card { display: flex; align-items: center; gap: 22rpx; padding: 26rpx 0; border-bottom: 4rpx solid var(--eco-accent); }
  .edit { width: 48rpx; height: 48rpx; }
  input { flex: 1; min-width: 0; height: 82rpx; font-size: 38rpx; font-weight: 600; }
  .count { color: var(--eco-muted); font-size: 26rpx; }
  .save-btn { margin-top: 60rpx; }
</style>
