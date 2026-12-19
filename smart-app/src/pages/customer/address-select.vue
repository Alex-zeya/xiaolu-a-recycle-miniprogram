<template>
  <view class="eco-page page">
    <view v-for="a in list" :key="a.addressId" class="addr eco-press" @click="choose(a)">
      <image class="pin" src="/static/images/eco/pin.png" mode="aspectFit" />
      <view class="lines">
        <text class="contact">{{ a.contactName }} {{ a.contactPhone }}</text>
        <text>{{ a.province }}{{ a.city }}{{ a.district }}{{ a.address }}</text>
      </view>
      <view class="eco-chevron"></view>
    </view>
    <view class="form">
      <view class="eco-dashes"></view>
      <view class="line">
        <input v-model="form.contactName" placeholder="联系人" />
        <input v-model="form.contactPhone" placeholder="手机号" />
      </view>
      <view class="line">
        <input v-model="form.province" placeholder="省，如广东省" />
        <input v-model="form.city" placeholder="市，如深圳市" />
        <input v-model="form.district" placeholder="区，如南山区" />
      </view>
      <input v-model="form.address" placeholder="详细地址" />
      <button class="eco-primary" @click="save">新增地址</button>
    </view>
  </view>
</template>

<script setup>import { reactive, ref } from 'vue';import { onShow } from '@dcloudio/uni-app';import { customerApi } from '@/api/business/xhg/customer-api';const list=ref([]);const form=reactive({contactName:'',contactPhone:'',province:'广东省',city:'深圳市',district:'南山区',address:''});onShow(load);async function load(){const token=uni.getStorageSync('customer_token');const r=await customerApi.addressList({token});list.value=r.data||[]}function choose(a){uni.setStorageSync('door_selected_address',JSON.stringify(a));uni.navigateBack()}async function save(){const token=uni.getStorageSync('customer_token');const r=await customerApi.addressSave({token,...form});uni.setStorageSync('door_selected_address',JSON.stringify(r.data));uni.navigateBack()}</script>
<style scoped>
  .page { padding: 8rpx 30rpx calc(48rpx + env(safe-area-inset-bottom)); background: #fff; }
  .addr, .line { display: flex; gap: 20rpx; align-items: center; }
  .addr { padding: 34rpx 4rpx; border-bottom: 1px solid var(--eco-line); }
  .lines { flex: 1; min-width: 0; font-size: 26rpx; color: var(--eco-body); }
  .pin { width: 42rpx; height: 42rpx; }
  .contact { display: block; font-weight: 600; font-size: 30rpx; margin-bottom: 10rpx; color: var(--eco-ink); }
  .eco-dashes { margin-top: 50rpx; }
  .form { display: flex; flex-direction: column; gap: 20rpx; }
  input { background: var(--eco-canvas); font-size: 26rpx; height: 90rpx; border-radius: 14rpx; padding: 0 20rpx; }
  .line input { min-width: 0; flex: 1; }
  .eco-primary { margin: 18rpx 0 0; }
</style>
