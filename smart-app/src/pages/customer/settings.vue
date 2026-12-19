<template>
  <view class="page">
    <view class="list">
      <view class="row" @click="callService">
        <text class="label">联系客服</text>
        <view class="right"><text>{{ setting.servicePhone }}</text><text class="arrow">></text></view>
      </view>
      <view class="row" @click="checkVersion">
        <text class="label">当前版本号</text>
        <view class="right"><text>{{ setting.appVersion }}</text><text class="arrow">></text></view>
      </view>
    </view>
    <text class="service-tip">服务时间：{{ setting.serviceTime }}</text>
    <button class="logout-btn" @click="logout">退出登录</button>
  </view>
</template>

<script setup>
  import { reactive } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const setting = reactive({ servicePhone: '076-9832-54822', serviceTime: '周一至周日9:00-21:00', appVersion: '4.11.11' });

  function token() { return uni.getStorageSync('customer_token'); }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/customer/login' });
      return;
    }
    try {
      const res = await customerApi.settings({ token: token() });
      Object.assign(setting, res.data || {});
    } catch (e) {
      console.error(e);
    }
  }

  function callService() {
    uni.makePhoneCall({ phoneNumber: setting.servicePhone });
  }

  function checkVersion() {
    uni.showModal({ title: '版本检测', content: `当前已是最新版本 ${setting.appVersion}`, showCancel: false });
  }

  function logout() {
    uni.showModal({
      title: '退出登录',
      content: '确定退出当前账号？未提现环保金会保留在账号内',
      success: async (res) => {
        if (!res.confirm) return;
        const currentToken = token();
        if (currentToken) {
          try {
            await customerApi.logout({ token: currentToken });
          } catch (e) {
            console.error(e);
          }
        }
        uni.removeStorageSync('customer_token');
        uni.removeStorageSync('customer_info');
        uni.removeStorageSync('door_selected_address');
        uni.showToast({ title: '已退出' });
        setTimeout(() => uni.reLaunch({ url: '/pages/customer/home' }), 500);
      },
    });
  }

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 190rpx; box-sizing: border-box; }
  .list { overflow: hidden; border-radius: 24rpx; background: #fff; box-shadow: 0 10rpx 28rpx rgba(112, 86, 22, .07); }
  .row { min-height: 108rpx; padding: 0 30rpx; display: flex; justify-content: space-between; align-items: center; border-bottom: 2rpx solid #f3ead8; }
  .row:last-child { border-bottom: none; }
  .label { color: #2c281f; font-size: 30rpx; font-weight: 700; }
  .right { display: flex; align-items: center; gap: 14rpx; color: #7a705c; font-size: 28rpx; }
  .arrow { color: #c7b47d; }
  .service-tip { display: block; margin: 28rpx 8rpx; color: #9a8f78; font-size: 25rpx; }
  .logout-btn { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(34rpx + env(safe-area-inset-bottom)); background: #f2ae1c; color: #fff; border-radius: 46rpx; height: 92rpx; line-height: 92rpx; font-size: 31rpx; font-weight: 800; }
</style>
