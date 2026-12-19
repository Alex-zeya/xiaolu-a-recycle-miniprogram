<template>
  <view class="page">
    <uni-nav-bar title="填写申报" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />

    <view class="card order-card">
      <view class="info-row"><text>回收订单编号</text><text>{{ order.orderNo || '-' }}</text></view>
      <view class="info-row"><text>时间</text><text>{{ formatDateTime(order.orderTime) }}</text></view>
      <view class="info-row"><text>地址</text><text>{{ order.address || '-' }}</text></view>
    </view>

    <view class="card">
      <view class="card-title">请选择需要申报的品类</view>
      <view v-for="item in categories" :key="item.typeCode" class="check-row" :class="{ disabled: item.reported }" @click="toggle(item)">
        <view class="box" :class="{ checked: selected.includes(item.typeCode), disabled: item.reported }">✓</view>
        <view class="check-main">
          <text class="type-name">{{ item.typeName }}</text>
          <text v-if="item.reported" class="tip">该品类已申报</text>
          <text v-else class="tip">取货重量：{{ formatCount(item.count) }}{{ item.unit || '' }}</text>
        </view>
      </view>
    </view>

    <view v-for="item in selectedCategories" :key="item.typeCode" class="card report-card">
      <view class="form-head">
        <text class="card-title">{{ item.typeName }}申报信息</text>
        <text class="remove-type" @click="toggle(item)">取消</text>
      </view>
      <view class="form-row"><text>取货重量</text><text>{{ formatCount(item.count) }}{{ item.unit || '' }}</text></view>
      <view class="form-row input-row">
        <text>异常重量</text>
        <view class="weight-input"><input v-model="formOf(item).abnormalCount" type="digit" /><text>{{ item.unit || '' }}</text></view>
      </view>
      <view class="section-title">详细描述</view>
      <textarea v-model="formOf(item).description" class="desc-input" maxlength="200" :placeholder="descPlaceholder" />
      <text class="count">{{ formOf(item).description.length }}/200字</text>
      <view class="section-title photo-title">异物照片</view>
      <view class="upload-list">
        <view v-for="(img, index) in formOf(item).images" :key="index" class="upload-item">
          <image :src="img.url" mode="aspectFill" @click="previewImage(item, index)" />
          <text class="remove-img" @click="removeImage(item, index)">×</text>
        </view>
        <view v-if="formOf(item).images.length < 6" class="upload-btn" @click="chooseImage(item)">＋</view>
      </view>
    </view>

    <view v-if="selectedCategories.length" class="card tip-card">
      <view class="card-title">温馨提示</view>
      <view class="upload-tip">以便我们尽快为您处理，请上传：
1、发现异物时桶内照片;
2、装有异物的外包装照片(没有则不传);
3、异物单独称重的照片</view>
    </view>

    <button class="submit" @click="submit">提交</button>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';

  const orderId = ref(null);
  const order = ref({});
  const categories = ref([]);
  const selected = ref([]);
  const forms = ref({});
  const descPlaceholder = '以便我们尽快为您处理，请按以下几点详细描述您的问题：\n1、异物的名称、大小、材质\n2、描述装异物的东西(如没有可不描述)\n例：用户投递一大袋石头，用蓝色袋子装的。';

  const selectedCategories = computed(() => categories.value.filter((item) => selected.value.includes(item.typeCode)));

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
    orderId.value = Number(options?.orderId || 0);
    const res = await workerApi.specialReportOrderForm({ token: token(), orderId: orderId.value });
    order.value = res.data || {};
    categories.value = res.data?.categories || [];
    selected.value = [];
    forms.value = {};
  }

  function ensureForm(item) {
    if (!forms.value[item.typeCode]) {
      forms.value[item.typeCode] = { abnormalCount: formatCount(item.count), description: '', images: [] };
    }
    return forms.value[item.typeCode];
  }

  function formOf(item) { return ensureForm(item); }

  function toggle(item) {
    if (item.reported) return;
    if (selected.value.includes(item.typeCode)) {
      selected.value = selected.value.filter((code) => code !== item.typeCode);
      return;
    }
    ensureForm(item);
    selected.value = [...selected.value, item.typeCode];
  }

  function imageValue(img) { return img.fileUrl || img.fileKey || img.url; }

  function chooseImage(item) {
    const form = ensureForm(item);
    const remain = 6 - form.images.length;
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
          form.images.push({ url: fileUrl || path, fileUrl, fileKey: uploadRes.data?.fileKey });
        } catch (e) {
          uni.showToast({ icon: 'none', title: '图片上传失败' });
        }
      }
    }).catch(() => {});
  }

  function removeImage(item, index) { ensureForm(item).images.splice(index, 1); }

  function previewImage(item, index) {
    const urls = ensureForm(item).images.map((img) => img.url);
    uni.previewImage({ urls, current: index });
  }

  function buildReports() {
    return selectedCategories.value.map((item) => {
      const form = ensureForm(item);
      return {
        typeCode: item.typeCode,
        abnormalCount: Number(form.abnormalCount || 0),
        description: form.description,
        imageUrl: form.images.map(imageValue).filter(Boolean).join(','),
      };
    });
  }

  function validate() {
    if (!selected.value.length) return '请选择申报品类';
    for (const item of selectedCategories.value) {
      const form = ensureForm(item);
      const abnormal = Number(form.abnormalCount || 0);
      const pickWeight = Number(item.count || 0);
      if (abnormal <= 0) return `${item.typeName}异常重量必须大于0`;
      if (abnormal > pickWeight) return `${item.typeName}异常重量不能超过取货重量`;
      if (!form.images.length) return `请上传${item.typeName}异物照片`;
    }
    return '';
  }

  async function submit() {
    const error = validate();
    if (error) {
      uni.showToast({ icon: 'none', title: error });
      return;
    }
    const reports = buildReports();
    await workerApi.submitSpecialReport({ token: token(), orderId: orderId.value, typeCodes: reports.map((item) => item.typeCode), reports });
    uni.showToast({ title: '申报成功' });
    setTimeout(() => uni.redirectTo({ url: '/pages/worker/special-report-records?tab=1' }), 500);
  }

  function goBack() { uni.navigateBack(); }
  onLoad(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 148rpx; box-sizing: border-box; }
  .card { margin-bottom: 24rpx; padding: 28rpx; border-radius: 26rpx; background: #fff; box-shadow: 0 14rpx 32rpx rgba(92, 70, 21, .08); }
  .report-card { border: 3rpx solid #f2ae1c; }
  .info-row, .form-row, .form-head { display: flex; justify-content: space-between; gap: 24rpx; align-items: center; }
  .info-row { padding: 14rpx 0; color: #645b49; font-size: 26rpx; }
  .info-row text:first-child, .form-row text:first-child { color: #9c8f72; flex-shrink: 0; }
  .info-row text:last-child { text-align: right; flex: 1; }
  .card-title { color: #2c281f; font-size: 31rpx; font-weight: 800; margin-bottom: 16rpx; }
  .check-row { display: flex; align-items: center; gap: 20rpx; padding: 24rpx 0; border-bottom: 2rpx solid #f4ecd9; }
  .check-row:last-child { border-bottom: none; }
  .check-row.disabled { opacity: .52; }
  .box { width: 44rpx; height: 44rpx; line-height: 40rpx; border-radius: 10rpx; border: 3rpx solid #d8c799; text-align: center; color: transparent; font-size: 26rpx; }
  .box.checked { background: #f2ae1c; border-color: #f2ae1c; color: #fff; }
  .box.disabled { background: #eee; border-color: #ddd; }
  .check-main { display: flex; flex-direction: column; gap: 8rpx; }
  .type-name { color: #2e2a21; font-size: 30rpx; font-weight: 700; }
  .tip { color: #a09376; font-size: 23rpx; }
  .remove-type { margin-bottom: 16rpx; color: #b07000; font-size: 24rpx; font-weight: 800; }
  .form-row { min-height: 60rpx; color: #4d4434; font-size: 26rpx; }
  .input-row { margin-top: 8rpx; }
  .weight-input { display: flex; align-items: center; gap: 10rpx; padding: 0 18rpx; border-radius: 16rpx; background: #f7f4ee; }
  .weight-input input { width: 150rpx; height: 62rpx; text-align: right; color: #2f2a20; font-size: 26rpx; }
  .section-title { margin-top: 22rpx; color: #3b3427; font-size: 27rpx; font-weight: 800; }
  .photo-title { margin-top: 18rpx; }
  .desc-input { width: 100%; height: 210rpx; box-sizing: border-box; padding: 18rpx; border-radius: 18rpx; background: #f7f4ee; color: #3d3528; font-size: 26rpx; line-height: 38rpx; margin-top: 14rpx; }
  .count { display: block; margin-top: 8rpx; text-align: right; color: #a09376; font-size: 22rpx; }
  .upload-list { display: flex; flex-wrap: wrap; gap: 16rpx; margin-top: 14rpx; }
  .upload-item, .upload-btn { position: relative; width: 144rpx; height: 144rpx; border-radius: 18rpx; overflow: hidden; background: #f7f4ee; }
  .upload-item image { width: 100%; height: 100%; }
  .upload-btn { display: flex; align-items: center; justify-content: center; color: #c49319; font-size: 48rpx; border: 2rpx dashed #d8c799; }
  .remove-img { position: absolute; right: 0; top: 0; width: 38rpx; height: 38rpx; line-height: 36rpx; text-align: center; border-bottom-left-radius: 18rpx; background: rgba(0, 0, 0, .55); color: #fff; font-size: 28rpx; }
  .tip-card { background: #fffaf0; border: 2rpx solid #f3dfad; }
  .tip-card .card-title { margin-bottom: 10rpx; }
  .upload-tip { color: #8d7a50; font-size: 24rpx; line-height: 38rpx; white-space: pre-line; }
  .submit { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(30rpx + env(safe-area-inset-bottom)); background: #f2ae1c; color: #fff; border-radius: 46rpx; }
</style>
