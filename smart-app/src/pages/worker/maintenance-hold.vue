<template>
  <view class="page">
    <uni-nav-bar title="挂起" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="card">
      <view class="title">故障信息</view>
      <view class="row"><text>站点编码</text><text>{{ order.siteCode || order.deviceCode || '-' }}</text></view>
      <view class="row"><text>回收机地址</text><text>{{ order.address || '-' }}</text></view>
      <view class="row"><text>订单时间</text><text>{{ formatTime(order.faultTime) }}</text></view>
      <view class="row"><text>故障原因</text><text>{{ order.faultReason || '-' }}</text></view>
    </view>
    <view class="card">
      <view class="title">挂起原因</view>
      <textarea v-model="holdReason" class="textarea" maxlength="100" placeholder="请输入挂起原因" />
      <text class="count">{{ holdReason.length }}/100字</text>
      <view class="title upload-title">上传图片</view>
      <view class="upload-list">
        <view v-for="(img, index) in images" :key="index" class="upload-item">
          <image :src="img.url" mode="aspectFill" @click="preview(index)" />
          <text class="remove" @click="removeImage(index)">×</text>
        </view>
        <view v-if="images.length < 6" class="upload-btn" @click="chooseImage">＋</view>
      </view>
    </view>
    <button class="submit" :disabled="loading" @click="submit">{{ loading ? '提交中...' : '挂起' }}</button>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';

  const faultOrderId = ref(null);
  const order = ref({});
  const holdReason = ref('');
  const images = ref([]);
  const loading = ref(false);

  function token() { return uni.getStorageSync('worker_token'); }
  function formatTime(value) { return value ? String(value).replace('T', ' ') : '-'; }
  function imageValue(img) { return img.fileUrl || img.fileKey || img.url; }

  async function load(options) {
    faultOrderId.value = Number(options?.faultOrderId || 0);
    const res = await workerApi.maintenanceFaultOrderDetail({ token: token(), faultOrderId: faultOrderId.value });
    order.value = res.data || {};
  }

  function chooseImage() {
    uni.chooseImage({ count: 6 - images.value.length, sizeType: ['compressed'], sourceType: ['album', 'camera'] }).then(async (res) => {
      for (const path of res.tempFilePaths) {
        const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, { url: '/xhg/worker-app/file-upload', token: token(), formData: { token: token() } });
        const fileUrl = uploadRes.data?.fileUrl || uploadRes.data?.fileKey || uploadRes.data;
        images.value.push({ url: fileUrl || path, fileUrl, fileKey: uploadRes.data?.fileKey });
      }
    }).catch(() => {});
  }

  function removeImage(index) { images.value.splice(index, 1); }
  function preview(index) { uni.previewImage({ urls: images.value.map((item) => item.url), current: index }); }

  async function submit() {
    if (!holdReason.value.trim()) { uni.showToast({ icon: 'none', title: '请输入挂起原因' }); return; }
    loading.value = true;
    try {
      await workerApi.maintenanceFaultOrderHold({ token: token(), faultOrderId: faultOrderId.value, holdReason: holdReason.value, holdImageUrl: images.value.map(imageValue).filter(Boolean).join(',') });
      uni.showToast({ title: '挂起成功' });
      setTimeout(() => uni.redirectTo({ url: '/pages/worker/maintenance-home' }), 500);
    } finally {
      loading.value = false;
    }
  }

  function goBack() { uni.navigateBack(); }
  onLoad(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f1e6; padding: 0 24rpx 140rpx; box-sizing: border-box; color: #29251d; }
  .card { margin-top: 22rpx; padding: 28rpx; border-radius: 22rpx; background: #fff; box-shadow: 0 14rpx 30rpx rgba(92,70,21,.08); }
  .title { color: #2c281f; font-size: 31rpx; font-weight: 900; margin-bottom: 18rpx; }
  .row { display: flex; justify-content: space-between; gap: 22rpx; padding: 13rpx 0; color: #8a7d64; font-size: 25rpx; }
  .row text:last-child { flex: 1; color: #4d4434; text-align: right; }
  .textarea { width: 100%; height: 210rpx; box-sizing: border-box; padding: 18rpx; border-radius: 16rpx; background: #f8f4ed; color: #3d3528; font-size: 26rpx; line-height: 38rpx; }
  .count { display: block; margin-top: 8rpx; text-align: right; color: #a09376; font-size: 22rpx; }
  .upload-title { margin-top: 22rpx; }
  .upload-list { display: flex; flex-wrap: wrap; gap: 16rpx; }
  .upload-item, .upload-btn { position: relative; width: 144rpx; height: 144rpx; border-radius: 18rpx; overflow: hidden; background: #f8f4ed; }
  .upload-item image { width: 100%; height: 100%; }
  .upload-btn { display: flex; align-items: center; justify-content: center; color: #c49319; font-size: 48rpx; border: 2rpx dashed #d8c799; }
  .remove { position: absolute; right: 0; top: 0; width: 38rpx; height: 38rpx; line-height: 36rpx; text-align: center; background: rgba(0,0,0,.55); color: #fff; }
  .submit { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(30rpx + env(safe-area-inset-bottom)); height: 88rpx; line-height: 88rpx; border-radius: 44rpx; background: #f2ae1c; color: #fff; font-size: 32rpx; }
</style>
