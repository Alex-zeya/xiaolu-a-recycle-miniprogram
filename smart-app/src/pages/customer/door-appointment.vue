<template>
  <view class="page">
    <view class="cell" @click="selectAddress"><text>取件地址</text><text>{{ addressText || '请选择' }}</text></view>
    <picker mode="selector" :range="timeOptions" @change="time=timeOptions[$event.detail.value]"><view class="cell"><text>预约回收时间</text><text>{{ time || '请选择' }}</text></view></picker>
    <view class="cell"><text>回收物品信息</text><text>{{ category }}</text></view>
    <view class="cell"><text>物品重量</text><text>{{ weight }}</text></view>
    <view v-if="weight === '其它数量自行填写'" class="cell"><text>自定义重量</text><input class="weight-input" type="digit" v-model="customWeight" placeholder="请输入重量(kg)" /></view>
    <view class="cell"><text>订单类型</text><text>上门回收</text></view>
    <view class="cell upload-cell">
      <view class="upload-label">物品照片<text class="required">*</text><text class="upload-tip">最多5张</text></view>
      <view class="upload-list">
        <view v-for="(img, index) in images" :key="index" class="upload-item">
          <image :src="img.url" mode="aspectFill" @click="previewImage(index)" />
          <text class="remove-img" @click="removeImage(index)">×</text>
        </view>
        <view v-if="images.length < 5" class="upload-btn" @click="chooseImage">＋</view>
      </view>
    </view>
    <textarea class="remark" v-model="remark" placeholder="备注信息（选填）" />
    <view class="income">预估收益：{{ estimateText }}<text>实际收益以骑手现场成交称重为准</text></view>
    <button class="submit" @click="submit">确认下单</button>
  </view>
</template>
<script setup>
  import { computed, ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';
  const category = ref(''); const weight = ref(''); const time = ref(''); const remark = ref(''); const customWeight = ref(''); const selectedAddress = ref(null); const addressText = ref('');
  const images = ref([]);
  const referencePrice = ref({ 衣服: 2, 裤子: 2, 床单被套: 2, 其他纺织物: 2 });
  const timeOptions = ref(['上午8:00-12:00', '下午13:00-18:00']);
  onLoad((o)=>{ category.value=decodeURIComponent(o.category||'衣服'); weight.value=decodeURIComponent(o.weight||''); });
  const estimateText = computed(()=>{ const price=Number(referencePrice.value[category.value] || 2); const raw=weight.value === '其它数量自行填写' ? customWeight.value : weight.value; const matched=String(raw || '').match(/\d+(\.\d+)?/); const minWeight=matched ? Number(matched[0]) : 0; if(minWeight<=0){ return '以骑手现场称重为准'; } const amount=(price * minWeight).toFixed(2); return `${amount}环保金以上`; });
  onShow(async()=>{ const a=uni.getStorageSync('door_selected_address'); if(a){ selectedAddress.value=JSON.parse(a); addressText.value=selectedAddress.value.province+selectedAddress.value.city+selectedAddress.value.district+selectedAddress.value.address; } const token=uni.getStorageSync('customer_token'); if(token){ const r=await customerApi.settings({token}); if(r.data?.doorRecycleReferencePrice){ referencePrice.value=r.data.doorRecycleReferencePrice; } if(Array.isArray(r.data?.doorAppointmentTimeOptions) && r.data.doorAppointmentTimeOptions.length){ timeOptions.value = r.data.doorAppointmentTimeOptions; if (time.value && !timeOptions.value.includes(time.value)) time.value = ''; } }});
  function selectAddress(){ uni.navigateTo({url:'/pages/customer/address-manage?select=1'}); }
  function chooseImage(){
    uni.chooseImage({ count: 5 - images.value.length, sizeType: ['compressed'], sourceType: ['album', 'camera'] }).then(async (res) => {
      for (const path of res.tempFilePaths) {
        try {
          const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, {
            url: '/xhg/customer-app/file-upload',
            token: uni.getStorageSync('customer_token'),
            formData: { token: uni.getStorageSync('customer_token') },
          });
          images.value.push({ fileKey: uploadRes.data?.fileKey || uploadRes.data, url: uploadRes.data?.fileUrl || path });
        } catch (e) {
          console.error('upload door image error', e);
        }
      }
    }).catch(() => {});
  }
  function removeImage(index){ images.value.splice(index, 1); }
  function previewImage(index){
    const urls = images.value.map(i => i.url);
    uni.previewImage({ urls, current: urls[index] });
  }
  async function submit(){ const token=uni.getStorageSync('customer_token'); if(!selectedAddress.value){uni.showToast({icon:'none',title:'请选择取件地址'});return;} if(!time.value){uni.showToast({icon:'none',title:'请选择预约时间'});return;} if(!images.value.length){uni.showToast({icon:'none',title:'请上传回收物品照片'});return;} let weightRange=weight.value; if(weight.value === '其它数量自行填写'){ if(!customWeight.value || !/^\d+(\.\d+)?$/.test(customWeight.value)){uni.showToast({icon:'none',title:'请填写自定义重量'});return;} weightRange=customWeight.value+'kg'; } const imageKeys=images.value.map(i=>i.fileKey).filter(Boolean).join(','); const r=await customerApi.doorOrderSubmit({token,addressId:selectedAddress.value.addressId,recycleCategory:category.value,weightRange,appointmentTime:time.value,remark:remark.value,imageKeys}); uni.removeStorageSync('door_selected_address'); uni.redirectTo({url:`/pages/customer/door-success?orderNo=${r.data.orderNo}`}); }
</script>
<style>
  .page{min-height:100vh;background:#f6f3ea;padding:24rpx}.cell{background:#fff;padding:28rpx;border-radius:16rpx;margin-bottom:18rpx;display:flex;justify-content:space-between;font-size:28rpx}.weight-input{flex:1;text-align:right;font-size:28rpx}.upload-cell{flex-direction:column;align-items:stretch}.upload-label{font-size:28rpx;margin-bottom:18rpx}.required{color:#e54d42;margin-left:6rpx}.upload-tip{color:#999;font-size:22rpx;margin-left:12rpx}.upload-list{display:flex;flex-wrap:wrap;gap:16rpx}.upload-item,.upload-btn{position:relative;width:144rpx;height:144rpx;border-radius:18rpx;overflow:hidden;background:#f8f4ed}.upload-item image{width:100%;height:100%}.remove-img{position:absolute;right:0;top:0;width:38rpx;height:38rpx;line-height:36rpx;text-align:center;color:#fff;background:rgba(0,0,0,.55);border-radius:0 0 0 14rpx}.upload-btn{display:flex;align-items:center;justify-content:center;color:#c49319;font-size:48rpx;border:2rpx dashed #d8c799}.remark{background:#fff;border-radius:16rpx;padding:24rpx;width:100%;box-sizing:border-box;height:150rpx}.income{margin:28rpx 0;color:#222;font-size:30rpx}.income text{display:block;color:#999;font-size:24rpx;margin-top:8rpx}.submit{background:#f4b400;color:#fff;border-radius:44rpx}
</style>
