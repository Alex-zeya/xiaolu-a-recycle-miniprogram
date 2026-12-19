<template>
  <view class="page">
    <view class="hero">
      <view class="hero-orb hero-orb-a"></view>
      <view class="hero-orb hero-orb-b"></view>
      <view class="hero-top">
        <view>
          <text class="kicker">骑手工作台</text>
          <text class="hello">{{ profile.workerName || '骑手' }}</text>
          <text class="phone">{{ profile.phone || '工作人员端' }}</text>
        </view>
      </view>
      <view class="scan-card" @click="scan">
        <view class="scan-icon">▣</view>
        <view class="scan-copy">
          <text class="scan-title">扫描回收机二维码</text>
          <text class="scan-desc">快速取货、终端授权登录</text>
        </view>
        <text class="scan-arrow">›</text>
      </view>
      <view class="wallet" @click="goWallet">
        <view>
          <text class="wallet-label">账户余额</text>
          <text class="wallet-desc">资金明细、充值、提现</text>
        </view>
        <text class="money">¥{{ formatMoney(profile.balance) }}</text>
      </view>
    </view>

    <view class="quick-grid">
      <view v-for="item in quickActions" :key="item.title" class="quick-item" @click="item.action">
        <view class="quick-icon" :class="item.className">{{ item.icon }}</view>
        <text>{{ item.title }}</text>
      </view>
    </view>

    <view class="section-title"><text>业务操作</text><text class="section-sub">常用工作台</text></view>
    <view class="action-list">
      <view class="action-row highlight" @click="goDepotDelivery">
        <view class="action-icon depot">入</view>
        <view><text class="action-name">交投点入库</text><text class="action-desc">批量入库交货，完成废品流转</text></view>
        <text class="arrow">›</text>
      </view>
      <view class="action-row" @click="goSpecialReport">
        <view class="action-icon report">申</view>
        <view><text class="action-name">特殊订单申报</text><text class="action-desc">重量异常、品类不符、箱体破损</text></view>
        <text class="arrow">›</text>
      </view>
      <view class="action-row" @click="goOpenPassword">
        <view class="action-icon password">密</view>
        <view><text class="action-name">修改开箱密码</text><text class="action-desc">用于回收机终端开箱登录校验</text></view>
        <text class="arrow">›</text>
      </view>
      <view class="action-row" @click="goHelpCenter">
        <view class="action-icon help">帮</view>
        <view><text class="action-name">帮助我们</text><text class="action-desc">客服反馈、操作教程、常见问题</text></view>
        <text class="arrow">›</text>
      </view>
      <view class="action-row logout-row" @click="confirmLogout">
        <view class="action-icon logout">退</view>
        <view><text class="action-name logout-name">退出登录</text><text class="action-desc">退出当前骑手账号，返回登录页</text></view>
        <text class="arrow logout-arrow">›</text>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const profile = ref({});
  const quickActions = [
    { title: '待接单', icon: '接', className: 'income', action: goIncome },
    { title: '已完成订单', icon: '✓', className: 'orders', action: () => uni.navigateTo({ url: '/pages/worker/my-orders' }) },
    { title: '我的回收机', icon: '机', className: 'device', action: () => uni.navigateTo({ url: '/pages/worker/my-devices' }) },
    { title: '账户钱包', icon: '账', className: 'wallet-entry', action: goWallet },
  ];

  function token() {
    return uni.getStorageSync('worker_token');
  }

  function formatMoney(value) {
    return Number(value || 0).toFixed(2);
  }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    const res = await workerApi.profile({ token: token() });
    profile.value = res.data || {};
  }

  function goIncome() {
    uni.navigateTo({ url: '/pages/worker/income' });
  }

  function goWallet() {
    uni.navigateTo({ url: '/pages/worker/wallet' });
  }

  function goDepotDelivery() {
    uni.navigateTo({ url: '/pages/worker/depot-delivery' });
  }

  function goSpecialReport() {
    uni.navigateTo({ url: '/pages/worker/special-report' });
  }

  function goOpenPassword() {
    uni.navigateTo({ url: '/pages/worker/open-password' });
  }

  function goHelpCenter() {
    uni.navigateTo({ url: '/pages/worker/help-center' });
  }

  function parseScanResult(scanResult) {
    const value = String(scanResult || '').trim();
    if (!value) return { deviceCode: '', timestamp: '', terminalPickup: false };
    const deviceMatched = value.match(/[?&](deviceCode|deviceId|deviceIdB)=([^&#]+)/);
    const timestampMatched = value.match(/[?&](timestamp|timestampB)=([^&#]+)/);
    const terminalPickup = value.includes('deviceIdB=') || value.includes('timestampB=') || value.includes('/terminal/pickup') || value.includes('terminal/pickup');
    if (!deviceMatched) return { deviceCode: value, timestamp: '', terminalPickup: false };
    try {
      return { deviceCode: decodeURIComponent(deviceMatched[2]), timestamp: timestampMatched ? decodeURIComponent(timestampMatched[2]) : '', terminalPickup };
    } catch (e) {
      return { deviceCode: deviceMatched[2], timestamp: timestampMatched ? timestampMatched[2] : '', terminalPickup };
    }
  }

  function scan() {
    uni.scanCode({
      success: async (res) => {
        const { deviceCode, timestamp, terminalPickup } = parseScanResult(res.result);
        if (deviceCode) {
          if (terminalPickup) {
            try {
              await workerApi.scanTerminalPickup({ token: token(), deviceCode, timestamp });
              uni.showToast({ icon: 'success', title: '已授权终端登录' });
            } catch (e) {
              uni.showToast({ icon: 'none', title: e.data?.msg || '授权失败' });
            }
            return;
          }
          uni.navigateTo({ url: `/pages/worker/pickup?deviceCode=${encodeURIComponent(deviceCode)}` });
          return;
        }
        uni.showToast({ icon: 'none', title: '未识别到箱体二维码' });
      },
      fail: () => uni.showToast({ icon: 'none', title: '扫码取消' }),
    });
  }

  function confirmLogout() {
    uni.showModal({
      title: '退出登录',
      content: '确认退出当前骑手账号吗？',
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

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: linear-gradient(180deg, #edf4ef 0, #f6f8f6 380rpx, #f6f8f6 100%); padding-bottom: 54rpx; color: #1f2c24; }
  .hero { position: relative; overflow: hidden; padding: 70rpx 30rpx 120rpx; background: linear-gradient(135deg, #1f2c24 0%, #23633f 58%, #eef5df 100%); color: #fff; border-radius: 0 0 44rpx 44rpx; }
  .hero-orb { position: absolute; border-radius: 50%; opacity: .75; }
  .hero-orb-a { width: 280rpx; height: 280rpx; right: -86rpx; top: 22rpx; background: rgba(255, 255, 255, .16); }
  .hero-orb-b { width: 190rpx; height: 190rpx; left: -70rpx; bottom: 82rpx; background: rgba(225, 246, 214, .22); }
  .hero-top { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: flex-start; padding-right: 150rpx; }
  .kicker { display: block; color: rgba(255,255,255,.72); font-size: 22rpx; font-weight: 800; }
  .hello { display: block; margin-top: 8rpx; font-size: 46rpx; font-weight: 900; color: #fff; }
  .phone { display: block; color: rgba(255,255,255,.7); font-size: 24rpx; margin-top: 10rpx; }
  .scan-card { position: relative; z-index: 1; margin-top: 36rpx; padding: 28rpx; border-radius: 30rpx; background: rgba(255,255,255,.96); color: #1f2c24; display: flex; align-items: center; box-shadow: 0 18rpx 38rpx rgba(15, 43, 25, .22); }
  .scan-icon { width: 88rpx; height: 88rpx; line-height: 88rpx; margin-right: 22rpx; border-radius: 26rpx; text-align: center; color: #fff; background: linear-gradient(135deg, #16884d 0, #1e9c5c 100%); font-size: 40rpx; font-weight: 900; box-shadow: 0 10rpx 20rpx rgba(22,136,77,.22); }
  .scan-copy { flex: 1; }
  .scan-title { display: block; color: #17251c; font-size: 31rpx; font-weight: 900; }
  .scan-desc { display: block; margin-top: 8rpx; color: #728176; font-size: 23rpx; }
  .scan-arrow { color: #9aac9f; font-size: 48rpx; line-height: 1; }
  .wallet { position: relative; z-index: 1; margin-top: 18rpx; padding: 26rpx 28rpx; border-radius: 28rpx; background: rgba(255,255,255,.14); color: #fff; display: flex; justify-content: space-between; align-items: center; border: 1rpx solid rgba(255,255,255,.2); }
  .wallet-label { display: block; font-size: 26rpx; font-weight: 800; }
  .wallet-desc { display: block; font-size: 22rpx; margin-top: 8rpx; color: rgba(255,255,255,.68); }
  .money { font-size: 46rpx; font-weight: 900; letter-spacing: 1rpx; }
  .quick-grid { margin: -76rpx 24rpx 26rpx; padding: 28rpx 10rpx; background: #fff; border-radius: 30rpx; display: grid; grid-template-columns: repeat(4, 1fr); box-shadow: 0 18rpx 42rpx rgba(74, 90, 68, .1); position: relative; z-index: 2; }
  .quick-item { text-align: center; color: #26342b; font-size: 24rpx; font-weight: 800; }
  .quick-icon { width: 74rpx; height: 74rpx; line-height: 74rpx; margin: 0 auto 12rpx; border-radius: 24rpx; color: #2c4f33; background: #eef6f0; font-size: 34rpx; font-weight: 900; }
  .quick-icon.income { color: #b85e16; background: #fff1df; }
  .quick-icon.orders { color: #16884d; background: #eaf6ef; }
  .quick-icon.device { color: #265c87; background: #eaf3fb; }
  .quick-icon.wallet-entry { color: #65521f; background: #f6efd8; }
  .section-title { margin: 34rpx 30rpx 16rpx; color: #26342b; font-size: 30rpx; font-weight: 900; display: flex; align-items: flex-end; justify-content: space-between; }
  .section-sub { color: #8a968e; font-size: 22rpx; font-weight: 500; }
  .action-list { margin: 0 24rpx; display: flex; flex-direction: column; gap: 18rpx; }
  .action-row { padding: 28rpx; display: flex; align-items: center; border-radius: 26rpx; background: #fff; box-shadow: 0 10rpx 28rpx rgba(74, 90, 68, .07); }
  .action-row.highlight { background: linear-gradient(135deg, #fff 0, #effaf3 100%); border: 1rpx solid #dfeee4; }
  .action-row:last-child { border-bottom: none; }
  .action-icon { width: 70rpx; height: 70rpx; line-height: 70rpx; margin-right: 20rpx; border-radius: 22rpx; text-align: center; font-size: 27rpx; font-weight: 900; flex-shrink: 0; }
  .action-icon.depot { color: #16884d; background: #eaf6ef; }
  .action-icon.report { color: #b85e16; background: #fff1df; }
  .action-icon.password { color: #265c87; background: #eaf3fb; }
  .action-icon.help { color: #65521f; background: #f6efd8; }
  .action-icon.logout { color: #d94830; background: #fff0ee; }
  .action-name { display: block; font-size: 30rpx; color: #26342b; font-weight: 900; }
  .action-desc { display: block; margin-top: 8rpx; color: #8a968e; font-size: 24rpx; }
  .arrow { margin-left: auto; font-size: 44rpx; color: #b7c5bb; }
  .logout-row { background: #fffafa; }
  .logout-name { color: #d94830; }
  .logout-arrow { color: #e2a49b; }
</style>
