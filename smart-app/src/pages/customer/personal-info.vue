<template>
  <view class="eco-page page">
    <view class="list">
      <view class="row editable profile" @click="goAvatar">
        <text class="label">头像</text>
        <view class="right">
          <image v-if="profile.headImageUrl" class="avatar" :src="profile.headImageUrl" mode="aspectFill" />
          <view v-else class="avatar"><eco-mascot portrait /></view>
          <text class="arrow">></text>
        </view>
      </view>
      <view class="row editable" @click="goNickname">
        <text class="label">昵称</text>
        <view class="right"><text class="value">{{ profile.nickName || '-' }}</text><text class="arrow">></text></view>
      </view>
      <picker mode="date" :value="profile.birthDate || ''" @change="onBirthdayChange">
        <view class="row editable">
          <text class="label">生日</text>
          <view class="right"><text class="value placeholder" :class="{ selected: profile.birthDate }">{{ profile.birthDate || '选择生日' }}</text><text class="arrow">></text></view>
        </view>
      </picker>
      <view class="row gender-row">
        <text class="label">性别</text>
        <view class="gender-options">
          <view class="gender" @click="saveGender(1)"><view class="radio" :class="{ active: profile.gender === 1 }" /><text>男</text></view>
          <view class="gender" @click="saveGender(2)"><view class="radio" :class="{ active: profile.gender === 2 }" /><text>女</text></view>
        </view>
      </view>
      <view class="row">
        <text class="label">登录手机号</text>
        <text class="value">{{ profile.maskPhone || '-' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
  /* global uni */
  import EcoMascot from '@/components/eco-mascot/index.vue';
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const profile = ref({});

  function token() {
    return uni.getStorageSync('customer_token');
  }

  async function loadProfile() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/customer/login' });
      return;
    }
    const res = await customerApi.profile({ token: token() });
    profile.value = res.data || {};
    uni.setStorageSync('customer_info', JSON.stringify({
      customerId: profile.value.customerId,
      phone: profile.value.phone,
      nickName: profile.value.nickName,
      headImageUrl: profile.value.headImageUrl,
    }));
  }

  async function updateProfile(data) {
    const res = await customerApi.profileUpdate({ token: token(), ...data });
    profile.value = res.data || profile.value;
    uni.showToast({ title: '已保存' });
  }

  function goAvatar() { uni.navigateTo({ url: '/pages/customer/avatar-edit' }); }
  function goNickname() { uni.navigateTo({ url: `/pages/customer/nickname-edit?nickName=${encodeURIComponent(profile.value.nickName || '')}` }); }
  function onBirthdayChange(e) { updateProfile({ birthDate: e.detail.value }); }
  function saveGender(gender) { if (profile.value.gender !== gender) updateProfile({ gender }); }

  onShow(loadProfile);
</script>

<style scoped>
  .page { background: var(--eco-canvas); padding: 24rpx; box-sizing: border-box; }
  .row.profile { background: linear-gradient(112deg,#dcf0ff,#eff8ff); min-height: 220rpx; }
  .profile .label { font-size: 34rpx; }
  .profile .arrow { color: #5a7994; }
  .list { background: #fff; border-radius: 20rpx; overflow: hidden; }
  .row { min-height: 116rpx; padding: 0 28rpx; display: flex; align-items: center; justify-content: space-between; border-bottom: 2rpx solid var(--eco-line); }
  .row:last-child { border-bottom: none; }
  .label { color: var(--eco-ink); font-size: 30rpx; font-weight: 500; }
  .right { text-align: right; max-width: 72%; display: flex; align-items: center; gap: 16rpx; }
  .value { color: var(--eco-body); font-size: 28rpx; }
  .placeholder { color: #99aaba; }
  .placeholder.selected { color: var(--eco-body); }
  .arrow { color: #bbb; font-size: 32rpx; }
  .avatar { position: relative; overflow: hidden; width: 140rpx; height: 140rpx; border-radius: 48rpx; border: 6rpx solid white; background: var(--eco-line); }
  .gender-options { display: flex; align-items: center; gap: 42rpx; }
  .gender { min-height: 88rpx; display: flex; align-items: center; gap: 12rpx; color: var(--eco-ink); font-size: 28rpx; }
  .radio { width: 34rpx; height: 34rpx; border-radius: 50%; border: 3rpx solid #ccc; box-sizing: border-box; }
  .radio.active { border: 10rpx solid var(--eco-accent); }
</style>
