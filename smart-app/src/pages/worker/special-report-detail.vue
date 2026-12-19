<template>
  <view class="page">
    <uni-nav-bar title="申报详情" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="card">
      <view class="info-row"><text>申报订单编号</text><text>{{ detail.reportNo || detail.orderNo || '-' }}</text></view>
      <view class="info-row"><text>申报人</text><text>{{ detail.workerText || '-' }}</text></view>
      <view class="info-row"><text>申报时间</text><text>{{ formatDateTime(detail.reportTime) }}</text></view>
      <view class="info-row"><text>回收订单编号</text><text>{{ detail.pickupOrderNo || '-' }}</text></view>
      <view class="info-row"><text>点位地址</text><text>{{ detail.address || '-' }}</text></view>
    </view>

    <view v-for="item in details" :key="item.detailId" class="card category-card">
      <view class="category-head">
        <text class="card-title">申报的品类信息</text>
        <text class="stamp" :class="stampClass(item.statusName)">{{ item.statusName }}</text>
      </view>
      <view class="type-line">品类：{{ item.typeName }}</view>
      <view v-if="isRejected" class="form-row"><text>打回原因</text><text>{{ item.rejectReason || detail.rejectReason || '-' }}</text></view>
      <view class="form-row"><text>取出量</text><text>{{ formatCount(item.count) }}公斤</text></view>

      <view v-if="isRejected" class="edit-row">
        <text>异常重量</text>
        <input v-model="item.abnormalCount" type="digit" @focus="touched = true" />
      </view>
      <view v-else class="form-row"><text>异常数量</text><text>{{ formatCount(item.abnormalCount) }}</text></view>

      <view v-if="isRejected" class="desc-box">
        <textarea v-model="item.description" maxlength="200" @focus="touched = true" placeholder="请输入详情描述" />
        <text class="count">{{ (item.description || '').length }}/200字</text>
      </view>
      <view v-else class="form-row"><text>详情描述</text><text>{{ item.description || '-' }}</text></view>

      <view v-if="imageList(item).length || isRejected" class="image-block">
        <view class="image-title">异物图片</view>
        <view class="upload-list">
          <view v-for="(img, imgIndex) in imageList(item)" :key="imgIndex" class="upload-item">
            <image :src="img" mode="aspectFill" @click="preview(item, imgIndex)" />
            <text v-if="isRejected" class="remove-img" @click="removeImage(item, imgIndex)">×</text>
          </view>
          <view v-if="isRejected && imageList(item).length < 6" class="upload-btn" @click="chooseImage(item)">＋</view>
        </view>
      </view>
    </view>

    <button v-if="isRejected" class="submit" :disabled="!canResubmit" @click="resubmit">重新提交({{ detail.remainingText || '剩余时间00时00分' }})</button>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';

  const errorOrderId = ref(null);
  const detail = ref({});
  const details = ref([]);
  const touched = ref(false);
  const isRejected = computed(() => Number(detail.value.status) === 4);
  const canResubmit = computed(() => isRejected.value && detail.value.editable && touched.value && details.value.length > 0);
  function token() { return uni.getStorageSync('worker_token'); }
  function formatCount(value) { return (Math.floor(Number(value || 0) * 100) / 100).toFixed(2); }
  function formatDateTime(value) {
    if (value === null || value === undefined || value === '') return '-';
    const text = String(value).trim();
    if (/^\d{14}$/.test(text)) return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)} ${text.slice(8, 10)}:${text.slice(10, 12)}:${text.slice(12, 14)}`;
    if (/^\d+$/.test(text)) {
      const date = new Date(Number(text) < 1e12 ? Number(text) * 1000 : Number(text));
      if (!Number.isNaN(date.getTime())) return localDateTime(date);
    }
    const normalized = text.replace('T', ' ').replace(/\//g, '-');
    return normalized.length >= 19 ? normalized.slice(0, 19) : normalized;
  }

  function localDateTime(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  async function load(options) {
    errorOrderId.value = Number(options?.errorOrderId || 0);
    const res = await workerApi.specialReportDetail({ token: token(), errorOrderId: errorOrderId.value });
    detail.value = res.data || {};
    details.value = (res.data?.details || []).map((item) => ({ ...item, imageUrlList: normalizeImageList(item) }));
    touched.value = false;
  }

  function stampClass(statusName) { return statusName === '已补款' ? 'paid' : statusName === '已打回' ? 'reject' : 'normal'; }
  function normalizeImageList(item) { return Array.isArray(item.imageUrlList) && item.imageUrlList.length ? item.imageUrlList : splitImageUrls(item.imageUrl); }
  function splitImageUrls(imageUrl) { return imageUrl ? String(imageUrl).split(',').map((url) => url.trim()).filter(Boolean) : []; }
  function imageList(item) { return Array.isArray(item.imageUrlList) ? item.imageUrlList : []; }
  function preview(item, index) { uni.previewImage({ urls: imageList(item), current: index }); }
  function chooseImage(item) {
    const remain = 6 - imageList(item).length;
    if (remain <= 0) return;
    uni.chooseImage({ count: remain, sizeType: ['compressed'], sourceType: ['album', 'camera'] }).then(async (res) => {
      for (const path of res.tempFilePaths) {
        try {
          const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, {
            url: '/xhg/worker-app/file-upload',
            token: token(),
            formData: { token: token() },
          });
          const fileUrl = uploadRes.data?.fileUrl || uploadRes.data?.fileKey || uploadRes.data;
          item.imageUrlList = [...imageList(item), fileUrl || path];
          touched.value = true;
        } catch (e) {
          uni.showToast({ icon: 'none', title: '图片上传失败' });
        }
      }
    }).catch(() => {});
  }
  function removeImage(item, index) { item.imageUrlList.splice(index, 1); touched.value = true; }

  async function resubmit() {
    const reports = details.value.map((item) => ({
      typeCode: item.typeCode,
      abnormalCount: Number(item.abnormalCount || 0),
      description: item.description,
      imageUrl: imageList(item).join(','),
    }));
    for (const item of details.value) {
      if (Number(item.abnormalCount || 0) <= 0) {
        uni.showToast({ icon: 'none', title: `${item.typeName}异常重量必须大于0` });
        return;
      }
      if (Number(item.abnormalCount || 0) > Number(item.count || 0)) {
        uni.showToast({ icon: 'none', title: `${item.typeName}异常重量不能超过取出量` });
        return;
      }
    }
    await workerApi.resubmitSpecialReport({ token: token(), errorOrderId: errorOrderId.value, reports });
    uni.showToast({ title: '重新提交成功' });
    setTimeout(() => uni.redirectTo({ url: '/pages/worker/special-report-records?tab=1' }), 500);
  }

  function goBack() { uni.navigateBack(); }
  onLoad(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 160rpx; box-sizing: border-box; }
  .card { margin-bottom: 24rpx; padding: 28rpx; border-radius: 26rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(92, 70, 21, .08); }
  .info-row, .form-row, .edit-row { display: flex; justify-content: space-between; gap: 24rpx; padding: 14rpx 0; color: #61594a; font-size: 25rpx; }
  .info-row text:first-child, .form-row text:first-child, .edit-row text:first-child { color: #9c8f72; flex-shrink: 0; }
  .info-row text:last-child, .form-row text:last-child { text-align: right; flex: 1; }
  .category-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
  .card-title { color: #2c281f; font-size: 30rpx; font-weight: 800; }
  .stamp { transform: rotate(-12deg); padding: 8rpx 18rpx; border: 3rpx solid #d94135; color: #d94135; border-radius: 8rpx; font-weight: 800; }
  .stamp.paid { border-color: #2877d8; color: #2877d8; }
  .stamp.normal { border-color: #d49b10; color: #d49b10; }
  .type-line { padding: 14rpx 0; color: #2f2a20; font-size: 28rpx; font-weight: 700; }
  .edit-row input { flex: 1; height: 72rpx; padding: 0 20rpx; background: #f7f4ee; border-radius: 16rpx; text-align: right; }
  .desc-box { margin-top: 16rpx; padding: 18rpx; border-radius: 18rpx; background: #f7f4ee; }
  .desc-box textarea { width: 100%; height: 150rpx; color: #3d3528; font-size: 26rpx; }
  .count { display: block; text-align: right; color: #a09376; font-size: 22rpx; }
  .image-block { padding-top: 14rpx; }
  .image-title { color: #9c8f72; font-size: 25rpx; }
  .upload-list { display: flex; flex-wrap: wrap; gap: 16rpx; margin-top: 14rpx; }
  .upload-item, .upload-btn { position: relative; width: 132rpx; height: 132rpx; border-radius: 18rpx; overflow: hidden; background: #f7f4ee; }
  .upload-item image { width: 100%; height: 100%; }
  .upload-btn { display: flex; align-items: center; justify-content: center; color: #c49319; font-size: 46rpx; border: 2rpx dashed #d8c799; }
  .remove-img { position: absolute; right: 0; top: 0; width: 38rpx; height: 38rpx; line-height: 36rpx; text-align: center; border-bottom-left-radius: 18rpx; background: rgba(0, 0, 0, .55); color: #fff; font-size: 28rpx; }
  .submit { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(30rpx + env(safe-area-inset-bottom)); background: #f2ae1c; color: #fff; border-radius: 46rpx; }
  .submit[disabled] { background: #d8d2c6; }
</style>
