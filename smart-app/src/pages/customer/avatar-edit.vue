<template>
  <view class="eco-page page">
    <view class="preview">
      <image v-if="avatarUrl" class="avatar" :src="avatarUrl" mode="aspectFill" />
      <view v-else class="avatar"><eco-mascot portrait /></view>
      <text class="tip">支持相册选择或拍照上传头像</text>
    </view>
    <button class="choose-btn eco-primary" @click="chooseAvatar">选择图片</button>
  </view>
</template>

<script setup>
  /* global uni */
  import EcoMascot from '@/components/eco-mascot/index.vue';
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';

  const avatarUrl = ref('');

  async function loadProfile() {
    const res = await customerApi.profile({ token: uni.getStorageSync('customer_token') });
    avatarUrl.value = res.data?.headImageUrl || '';
  }

  function chooseAvatar() {
    uni.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'] }).then(async (res) => {
      const path = res.tempFilePaths[0];
      const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, {
        url: '/xhg/customer-app/file-upload',
        token: uni.getStorageSync('customer_token'),
        formData: { token: uni.getStorageSync('customer_token') },
      });
      const imageKey = uploadRes.data?.fileKey || uploadRes.data?.fileUrl || uploadRes.data || path;
      const imageUrl = uploadRes.data?.fileUrl || path;
      await customerApi.profileUpdate({ token: uni.getStorageSync('customer_token'), headImageUrl: imageKey });
      avatarUrl.value = imageUrl;
      uni.showToast({ title: '头像已更新' });
      setTimeout(() => uni.navigateBack(), 500);
    }).catch(() => {});
  }

  onShow(loadProfile);
</script>

<style scoped>
  .page { background: linear-gradient(#d9efff,#fff 820rpx); padding: 48rpx 32rpx; }
  .preview { display: flex; flex-direction: column; align-items: center; margin-top: 80rpx; }
  .avatar { position: relative; overflow: hidden; width: 394rpx; height: 394rpx; border: 12rpx solid #fff; box-shadow: 0 0 0 2rpx #d3e8f5, 0 24rpx 60rpx rgba(14,89,158,.12); border-radius: 50%; background: #fff; }
  .tip { margin-top: 54rpx; color: var(--eco-muted); font-size: 26rpx; }
  .choose-btn { margin: 76rpx 76rpx 0; background: var(--eco-accent); color: #fff; border-radius: 44rpx; }
</style>
