<template>
  <view class="page">
    <uni-nav-bar title="设置" :border="false" :status-bar="true" />
    <view class="menu">
      <view class="menu-row" @click="goOpenPassword"><text>修改登录及开箱密码</text><text class="arrow">›</text></view>
      <view class="menu-row" @click="goPrivacy"><text>隐私政策</text><text class="arrow">›</text></view>
      <view class="menu-row static"><text>当前版本:{{ appVersion || '-' }}</text></view>
    </view>
    <button class="logout" @click="confirmLogout">退出登录</button>
    <view class="bottom-tabs">
      <view class="bottom-item" @click="goHome"><view class="nav-icon home-icon"><view></view></view><text>首页</text></view>
      <view class="bottom-item active"><view class="nav-icon user-icon"><view class="user-head"></view><view class="user-body"></view></view><text>我的</text></view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const appVersion = ref(getCachedBrandConfig().appVersion || '');

  function goHome() { uni.redirectTo({ url: '/pages/worker/maintenance-home' }); }
  function goOpenPassword() { uni.navigateTo({ url: '/pages/worker/open-password' }); }
  function goPrivacy() { uni.navigateTo({ url: '/pages/worker/maintenance-privacy' }); }
  function confirmLogout() {
    uni.showModal({
      title: '退出登录',
      content: '确认退出当前账号吗？',
      confirmText: '退出',
      confirmColor: '#d94830',
      success: (res) => {
        if (!res.confirm) return;
        uni.removeStorageSync('worker_token');
        uni.removeStorageSync('worker_info');
        uni.redirectTo({ url: '/pages/worker/login' });
      },
    });
  }

  async function loadConfig() {
    const config = await refreshBrandConfig();
    appVersion.value = config.appVersion || '';
  }

  onShow(loadConfig);
</script>

<style>
  .page { height: 100vh; overflow: hidden; background: #f6f1e6; padding: 24rpx; box-sizing: border-box; }
  .menu { overflow: hidden; border-radius: 22rpx; background: #fff; box-shadow: 0 14rpx 30rpx rgba(92,70,21,.08); }
  .menu-row { min-height: 96rpx; padding: 0 28rpx; display: flex; align-items: center; justify-content: space-between; border-bottom: 2rpx solid #f4ecd9; color: #29251d; font-size: 29rpx; font-weight: 800; }
  .menu-row:last-child { border-bottom: none; }
  .menu-row.static { color: #8a7d64; font-weight: 600; }
  .arrow { color: #b7aa90; font-size: 44rpx; }
  .logout { position: fixed; left: 28rpx; right: 28rpx; bottom: calc(126rpx + env(safe-area-inset-bottom)); height: 80rpx; line-height: 80rpx; border-radius: 40rpx; background: #f2ae1c; color: #fff; font-size: 30rpx; z-index: 3; }
  .bottom-tabs { position: fixed; left: 0; right: 0; bottom: 0; display: flex; align-items: center; height: calc(90rpx + env(safe-area-inset-bottom)); box-sizing: border-box; background: #fff; border-top: 1rpx solid #f0e8d6; box-shadow: 0 -4rpx 14rpx rgba(92,70,21,.05); z-index: 20; }
  .bottom-item { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6rpx; color: #9a8f78; font-size: 20rpx; line-height: 28rpx; font-weight: 800; }
  .bottom-item.active { color: #d39000; }
  .nav-icon { position: relative; width: 44rpx; height: 44rpx; }
  .home-icon::before { content: ''; position: absolute; left: 12rpx; top: 4rpx; width: 16rpx; height: 16rpx; border-left: 5rpx solid currentColor; border-top: 5rpx solid currentColor; transform: rotate(45deg); border-radius: 3rpx; }
  .home-icon view { position: absolute; left: 9rpx; top: 24rpx; width: 16rpx; height: 14rpx; border: 5rpx solid currentColor; border-top: none; border-radius: 0 0 6rpx 6rpx; box-sizing: border-box; }
  .user-head { position: absolute; left: 10rpx; top: 2rpx; width: 24rpx; height: 24rpx; border-radius: 50%; background: currentColor; }
  .user-body { position: absolute; left: 2rpx; top: 28rpx; width: 40rpx; height: 16rpx; border-radius: 16rpx 16rpx 6rpx 6rpx; background: currentColor; }
</style>
