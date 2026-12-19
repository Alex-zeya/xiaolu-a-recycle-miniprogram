<template>
  <view class="page">
    <view class="preview">
      <image v-if="avatarUrl" class="avatar" :src="avatarUrl" mode="aspectFill" />
      <text v-else class="avatar avatar-placeholder">我</text>
      <text class="tip">支持相册选择或拍照上传头像</text>
    </view>
    <button class="choose-btn" @click="chooseAvatar">选择图片</button>
  </view>
</template>

<script setup>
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

<style>
  .page { min-height: 100vh; background: #f6f6f6; padding: 48rpx 32rpx; }
  .preview { display: flex; flex-direction: column; align-items: center; margin-top: 80rpx; }
  .avatar { width: 220rpx; height: 220rpx; border-radius: 50%; background: #fff; box-shadow: 0 16rpx 36rpx rgba(0,0,0,.08); }
  .avatar-placeholder { display: flex; align-items: center; justify-content: center; background: #f2ae1c; color: #fff; font-size: 74rpx; font-weight: 900; }
  .tip { margin-top: 28rpx; color: #888; font-size: 26rpx; }
  .choose-btn { margin-top: 80rpx; background: #07c160; color: #fff; border-radius: 44rpx; }
</style>
