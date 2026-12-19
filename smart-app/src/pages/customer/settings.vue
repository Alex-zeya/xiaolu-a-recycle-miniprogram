<template>
  <view class="eco-page page">
    <view class="list">
      <view class="row" @click="callService">
        <image class="icon" src="/static/images/eco/headset.png" /><text class="label">联系客服</text>
        <view class="right"><text>{{ setting.servicePhone }}</text><text class="arrow">></text></view>
      </view>
      <view class="row" @click="checkVersion">
        <view class="icon brand-mark"><eco-mascot portrait /></view><text class="label">当前版本号</text>
        <view class="right"><text>{{ setting.appVersion }}</text><text class="arrow">></text></view>
      </view>
    </view>
    <text class="service-tip">服务时间：{{ setting.serviceTime }}</text>
    <button class="logout-btn" @click="logout">退出登录</button>
  </view>
</template>

<script>
  export default { name: 'CustomerSettings' };
</script>

<script setup>
  /* global uni */
  import EcoMascot from '@/components/eco-mascot/index.vue';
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

<style scoped>
  .page { background: var(--eco-canvas); padding: 20rpx var(--eco-gutter) calc(190rpx + env(safe-area-inset-bottom)); box-sizing: border-box; }
  .icon { width: 50rpx; height: 50rpx; margin-right: 18rpx; flex-shrink: 0; }
  .brand-mark { position: relative; border-radius: 50%; overflow: hidden; }
  .list { overflow: hidden; border-radius: 24rpx; background: #fff; }
  .row { min-height: 124rpx; padding: 0 30rpx; display: flex; justify-content: space-between; align-items: center; border-bottom: 2rpx solid var(--eco-line); }
  .row:last-child { border-bottom: none; }
  .label { margin-right: auto; flex-shrink: 0; color: var(--eco-ink); font-size: 30rpx; font-weight: 700; }
  .right { min-width: 0; margin-left: 24rpx; display: flex; align-items: center; gap: 14rpx; color: var(--eco-body); font-size: 28rpx; }
  .arrow { color: #99aaba; }
  .service-tip { display: block; margin: 28rpx 8rpx; color: var(--eco-muted); font-size: 25rpx; }
  .logout-btn { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(34rpx + env(safe-area-inset-bottom)); background: white; color: #b34233; border-radius: 46rpx; height: 92rpx; line-height: 92rpx; font-size: 31rpx; font-weight: 600; }
</style>
