<template>
  <view class="page">
    <view class="form-card">
      <view class="field"><text class="label required">联系人</text><input v-model="form.contactName" placeholder="请填写取件人姓名" /></view>
      <view class="field"><text class="label required">手机号码</text><input v-model="form.contactPhone" type="number" maxlength="11" placeholder="请填写11位手机号" /></view>
      <picker mode="region" :value="region" @change="onRegionChange">
        <view class="field"><text class="label required">城区</text><view class="picker-value"><text :class="{ placeholder: !regionText }">{{ regionText || '请选择省/市/区' }}</text><text class="arrow">></text></view></view>
      </picker>
      <view class="textarea-field">
        <text class="label required">详细地址</text>
        <textarea v-model="form.address" placeholder="街道、小区、楼栋、门牌号等" maxlength="120" />
      </view>
    </view>
    <view class="bottom-safe">
      <button class="save-btn" :disabled="!canSave" @click="save">保存地址</button>
    </view>
  </view>
</template>

<script setup>
  import { computed, reactive, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const addressId = ref(null);
  const selectMode = ref(false);
  const region = ref(['广东省', '深圳市', '南山区']);
  const form = reactive({ contactName: '', contactPhone: '', province: '', city: '', district: '', address: '' });
  const regionText = computed(() => form.province && form.city && form.district ? `${form.province} ${form.city} ${form.district}` : '');
  const canSave = computed(() => form.contactName.trim() && /^1\d{10}$/.test(form.contactPhone) && form.province && form.city && form.district && form.address.trim());

  onLoad(async (options) => {
    selectMode.value = options.select === '1';
    if (options.addressId) {
      addressId.value = Number(options.addressId);
      await loadAddress();
    }
  });

  function token() { return uni.getStorageSync('customer_token'); }

  async function loadAddress() {
    const res = await customerApi.addressList({ token: token() });
    const item = (res.data || []).find((addr) => Number(addr.addressId) === Number(addressId.value));
    if (!item) return;
    form.contactName = item.contactName || '';
    form.contactPhone = item.contactPhone || '';
    form.province = item.province || '';
    form.city = item.city || '';
    form.district = item.district || '';
    form.address = item.address || '';
    region.value = [form.province, form.city, form.district];
  }

  function onRegionChange(e) {
    region.value = e.detail.value;
    form.province = region.value[0];
    form.city = region.value[1];
    form.district = region.value[2];
  }

  function validate() {
    if (!form.contactName.trim()) return '请填写联系人';
    if (!/^1\d{10}$/.test(form.contactPhone)) return '请填写正确的手机号码';
    if (!form.province || !form.city || !form.district) return '请选择城区';
    if (!form.address.trim()) return '请填写详细地址';
    return '';
  }

  async function save() {
    const error = validate();
    if (error) {
      uni.showToast({ icon: 'none', title: error });
      return;
    }
    const res = await customerApi.addressSave({ token: token(), addressId: addressId.value, ...form });
    uni.showToast({ title: '已保存' });
    if (selectMode.value) {
      uni.setStorageSync('door_selected_address', JSON.stringify(res.data));
    }
    setTimeout(() => uni.navigateBack(), 500);
  }
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 150rpx; box-sizing: border-box; }
  .form-card { background: #fff; border-radius: 24rpx; overflow: hidden; }
  .field { min-height: 104rpx; display: flex; align-items: center; justify-content: space-between; padding: 0 28rpx; border-bottom: 2rpx solid #f3f0e8; }
  .label { color: #2c281f; font-size: 29rpx; font-weight: 700; }
  .required::before { content: '*'; color: #e64340; margin-right: 6rpx; }
  input { flex: 1; text-align: right; font-size: 28rpx; color: #333; }
  .picker-value { display: flex; align-items: center; gap: 12rpx; color: #333; font-size: 28rpx; }
  .placeholder { color: #aaa; }
  .arrow { color: #bbb; font-size: 30rpx; }
  .textarea-field { padding: 28rpx; }
  textarea { width: 100%; height: 180rpx; margin-top: 20rpx; padding: 20rpx; box-sizing: border-box; background: #f8f6ef; border-radius: 16rpx; font-size: 28rpx; }
  .bottom-safe { position: fixed; left: 0; right: 0; bottom: 0; padding: 20rpx 28rpx calc(32rpx + env(safe-area-inset-bottom)); background: rgba(246, 243, 234, .96); }
  .save-btn { background: #f2ae1c; color: #fff; border-radius: 44rpx; }
  .save-btn[disabled] { opacity: .48; }
</style>
