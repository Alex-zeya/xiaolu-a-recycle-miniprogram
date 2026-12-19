<template>
  <view class="eco-page booking">
    <view class="eco-card group pickup">
      <view class="eco-dashes"></view>
      <view class="cell eco-press" @click="selectAddress">
        <image src="/static/images/eco/map.png" class="pin" mode="aspectFit" />
        <view class="address">
          <text class="primary">{{ addressText || '选择取件地址' }}</text>
          <text class="contact" v-if="selectedAddress">{{ selectedAddress.contactName }}　{{ selectedAddress.contactPhone }}</text>
        </view>
        <view class="eco-chevron"></view>
      </view>
      <picker mode="selector" :range="timeOptions" @change="time = timeOptions[$event.detail.value]">
        <view class="cell schedule">
          <text>预约时间</text>
          <text class="choice">{{ time || '请选择时间段' }}</text><view class="eco-chevron"></view>
        </view>
      </picker>
    </view>
    <view class="eco-card group">
      <view class="cell"><text>回收品类</text><text class="info">{{ category }}</text></view>
      <view class="cell">
        <text>预估重量</text>
        <input v-if="weight === '其它数量自行填写'" class="weight-input" type="digit" v-model="customWeight" placeholder="请输入重量（kg）" />
        <text v-else class="info">{{ weight }}</text>
      </view>
      <view class="upload">
        <view class="upload-label">物品照片<text class="required">*</text><text class="limit">{{ images.length }} / 5</text></view>
        <view class="images">
          <view v-for="(img, index) in images" :key="index" class="photo">
            <image :src="img.url" class="picture" mode="aspectFill" @click="previewImage(index)" />
            <text class="remove" @click="removeImage(index)">×</text>
          </view>
          <view v-if="images.length < 5" class="photo add" @click="chooseImage">{{ uploading ? '上传中' : '＋' }}</view>
        </view>
      </view>
      <textarea class="remark" v-model="remark" placeholder="给骑手留言（选填）" />
    </view>
    <view class="estimate">
      <text>预估收益　{{ estimateText }}</text>
      <text class="hint">实际收益以骑手上门称重为准</text>
    </view>
    <button class="eco-primary" :disabled="submitting || uploading" :loading="submitting" @click="submit">{{ submitting ? '正在提交' : '确认下单' }}</button>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';
  const category = ref('');
  const weight = ref('');
  const time = ref('');
  const remark = ref('');
  const customWeight = ref('');
  const selectedAddress = ref(null);
  const addressText = ref('');
  const images = ref([]);
  const uploading = ref(false);
  const submitting = ref(false);
  const referencePrice = ref({ 衣服: 2, 裤子: 2, 床单被套: 2, 其他纺织物: 2 });
  const timeOptions = ref(['上午8:00-12:00', '下午13:00-18:00']);
  onLoad((o) => {
    category.value = decodeURIComponent(o.category || '衣服');
    weight.value = decodeURIComponent(o.weight || '');
  });
  const estimateText = computed(() => {
    const price = Number(referencePrice.value[category.value] || 2);
    const raw = weight.value === '其它数量自行填写' ? customWeight.value : weight.value;
    const matched = String(raw || '').match(/\d+(\.\d+)?/);
    const minWeight = matched ? Number(matched[0]) : 0;
    if (minWeight <= 0) {
      return '以骑手现场称重为准';
    }
    const amount = (price * minWeight).toFixed(2);
    return `${amount}环保金以上`;
  });
  onShow(async () => {
    const a = uni.getStorageSync('door_selected_address');
    if (a) {
      selectedAddress.value = JSON.parse(a);
      addressText.value =
        selectedAddress.value.province +
        selectedAddress.value.city +
        selectedAddress.value.district +
        selectedAddress.value.address;
    }
    const token = uni.getStorageSync('customer_token');
    if (token) {
      const r = await customerApi.settings({ token });
      if (r.data?.doorRecycleReferencePrice) {
        referencePrice.value = r.data.doorRecycleReferencePrice;
      }
      if (Array.isArray(r.data?.doorAppointmentTimeOptions) && r.data.doorAppointmentTimeOptions.length) {
        timeOptions.value = r.data.doorAppointmentTimeOptions;
        if (time.value && !timeOptions.value.includes(time.value)) time.value = '';
      }
    }
  });
  function selectAddress() {
    uni.navigateTo({ url: '/pages/customer/address-manage?select=1' });
  }
  function chooseImage() {
    if (uploading.value || submitting.value) return;
    uploading.value = true;
    uni
      .chooseImage({
        count: 5 - images.value.length,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
      })
      .then(async (res) => {
        for (const path of res.tempFilePaths) {
          try {
            const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, {
              url: '/xhg/customer-app/file-upload',
              token: uni.getStorageSync('customer_token'),
              formData: { token: uni.getStorageSync('customer_token') },
            });
            images.value.push({
              fileKey: uploadRes.data?.fileKey || uploadRes.data,
              url: uploadRes.data?.fileUrl || path,
            });
          } catch (e) {
            uni.showToast({ icon: 'none', title: '照片上传失败，请重试' });
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        uploading.value = false;
      });
  }
  function removeImage(index) {
    images.value.splice(index, 1);
  }
  function previewImage(index) {
    const urls = images.value.map((i) => i.url);
    uni.previewImage({ urls, current: urls[index] });
  }
  async function submit() {
    if (submitting.value || uploading.value) return;
    const token = uni.getStorageSync('customer_token');
    if (!selectedAddress.value) {
      uni.showToast({ icon: 'none', title: '请选择取件地址' });
      return;
    }
    if (!time.value) {
      uni.showToast({ icon: 'none', title: '请选择预约时间' });
      return;
    }
    if (!images.value.length) {
      uni.showToast({ icon: 'none', title: '请上传回收物品照片' });
      return;
    }
    let weightRange = weight.value;
    if (weight.value === '其它数量自行填写') {
      if (!customWeight.value || !/^\d+(\.\d+)?$/.test(customWeight.value)) {
        uni.showToast({ icon: 'none', title: '请填写自定义重量' });
        return;
      }
      weightRange = customWeight.value + 'kg';
    }
    const imageKeys = images.value
      .map((i) => i.fileKey)
      .filter(Boolean)
      .join(',');
    submitting.value = true;
    try {
      const r = await customerApi.doorOrderSubmit({
        token,
        addressId: selectedAddress.value.addressId,
        recycleCategory: category.value,
        weightRange,
        appointmentTime: time.value,
        remark: remark.value,
        imageKeys,
      });
      if (!r.data?.orderNo) throw new Error('未收到订单编号，请查看订单');
      uni.removeStorageSync('door_selected_address');
      uni.redirectTo({
        url: `/pages/customer/door-success?orderNo=${r.data.orderNo}`,
        fail: () => {
          uni.setStorageSync('customer_order_tab', 1);
          uni.switchTab({ url: '/pages/customer/orders' });
        },
      });
    } catch (error) {
      submitting.value = false;
      if (!error?.data?.msg)
        uni.showToast({ icon: 'none', title: error?.message || '提交未确认，请先查看订单' });
    }
  }
</script>

<style scoped>
  .booking { padding: 16rpx var(--eco-gutter) calc(46rpx + env(safe-area-inset-bottom)); }
  .group { padding: 0 30rpx; margin-bottom: 22rpx; }
  .cell { display: flex; align-items: center; gap: 16rpx; padding: 30rpx 0; min-height: 46rpx; }
  .cell + .cell, .schedule, .upload { border-top: 1px solid var(--eco-line); }
  .pickup { overflow: hidden; }
  .eco-dashes { margin: 0 -30rpx; }
  .pin { width: 102rpx; height: 102rpx; flex-shrink: 0; }
  .address { flex: 1; overflow-wrap: anywhere; }
  .primary { font-size: 32rpx; font-weight: 600; }
  .contact, .hint { display: block; margin-top: 10rpx; font-size: 25rpx; color: var(--eco-muted); }
  .eco-chevron { color: #8da2bd; }
  .schedule { font-weight: 550; }
  .choice, .info, .limit { margin-left: auto; color: var(--eco-accent); text-align: right; }
  .info { color: var(--eco-body); }
  .weight-input { flex: 1; text-align: right; font-size: 28rpx; }
  .upload { padding: 28rpx 0; }
  .upload-label, .images { display: flex; align-items: center; }
  .required { color: #c04232; margin-left: 6rpx; }
  .limit { color: var(--eco-muted); font-size: 24rpx; }
  .images { margin-top: 20rpx; flex-wrap: wrap; gap: 12rpx; }
  .photo { width: 144rpx; height: 144rpx; border-radius: 20rpx; overflow: hidden; position: relative; }
  .picture { width: 100%; height: 100%; }
  .remove { position: absolute; top: 0; right: 0; background: rgba(23,39,36,.72); color: white; border-radius: 0 0 0 14rpx; padding: 0 14rpx; }
  .add { box-sizing: border-box; border: 2rpx dashed #77b2e0; text-align: center; color: var(--eco-accent); background: #ebf6ff; font-size: 34rpx; line-height: 144rpx; }
  .remark { width: 100%; height: 148rpx; padding: 24rpx 0; box-sizing: border-box; border-top: 1px solid var(--eco-line); font-size: 28rpx; }
  .estimate { margin: 26rpx 0 38rpx; padding: 22rpx 28rpx; background: #fff3d2; border-radius: 18rpx; font-size: 32rpx; font-weight: 650; color: var(--eco-accent); }
  .hint { color: #76653f; font-weight: 400; }
</style>
