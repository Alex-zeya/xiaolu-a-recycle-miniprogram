<template>
  <view class="page">
    <uni-nav-bar title="账户余额" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="balance-card">
      <view class="balance-orbit"></view>
      <text class="balance-label">可用余额</text>
      <text class="balance-value">¥{{ formatMoney(profile.balance) }}</text>
      <view class="balance-actions">
        <button class="primary" @click="openRecharge">充值</button>
        <button class="secondary" @click="goWithdraw">提现</button>
      </view>
    </view>

    <view class="tabs">
      <view class="tab" :class="{ active: currentTab === 'flow' }" @click="switchTab('flow')">资金明细</view>
      <view class="tab" :class="{ active: currentTab === 'recharge' }" @click="switchTab('recharge')">充值记录</view>
      <view class="tab" :class="{ active: currentTab === 'withdraw' }" @click="switchTab('withdraw')">提现记录</view>
    </view>

    <view v-if="records.length" class="record-list">
      <view v-for="item in records" :key="recordKey(item)" class="record-card">
        <view class="record-main">
          <view>
            <text class="record-title">{{ recordTitle(item) }}</text>
            <text class="record-time">{{ item.createTime || '-' }}</text>
          </view>
          <text class="record-amount" :class="amountClass(item)">{{ amountText(item) }}</text>
        </view>
        <view class="record-meta">
          <text>{{ recordMeta(item) }}</text>
          <text v-if="item.statusName" class="status">{{ item.statusName }}</text>
        </view>
        <button v-if="canReceive(item)" class="receive-btn" @click="confirmReceipt(item)">确认收款</button>
      </view>
    </view>
    <view v-else class="empty">暂无记录</view>
    <view v-if="records.length && hasMore" class="load-more" @click="loadMore">{{ loadingMore ? '加载中...' : '加载更多' }}</view>

    <uni-popup ref="rechargePopup" type="center">
      <view class="popup">
        <text class="popup-title">骑手充值</text>
        <input v-model="rechargeAmount" type="digit" placeholder="请输入充值金额" />
        <button class="primary full" :disabled="rechargeLoading" @click="submitRecharge">{{ rechargeLoading ? '下单中...' : '立即充值' }}</button>
        <button class="cancel" @click="closeRecharge">取消</button>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad, onReachBottom, onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const profile = ref({});
  const records = ref([]);
  const currentTab = ref('flow');
  const rechargePopup = ref(null);
  const rechargeAmount = ref('');
  const rechargeLoading = ref(false);
  const pageNum = ref(1);
  const pageSize = 20;
  const total = ref(0);
  const loadingMore = ref(false);
  const hasMore = computed(() => records.value.length < total.value);

  function token() { return uni.getStorageSync('worker_token'); }
  function formatMoney(value) { return Number(value || 0).toFixed(2); }
  function goBack() { uni.navigateBack(); }
  function goWithdraw() { uni.navigateTo({ url: '/pages/worker/withdraw' }); }

  async function loadProfile() {
    const res = await workerApi.profile({ token: token() });
    profile.value = res.data || {};
  }

  async function loadRecords(reset = true) {
    if (reset) {
      pageNum.value = 1;
    } else {
      if (loadingMore.value || !hasMore.value) return;
      loadingMore.value = true;
    }
    const nextPageNum = reset ? 1 : pageNum.value + 1;
    const param = { token: token(), pageNum: nextPageNum, pageSize };
    try {
      let res;
      if (currentTab.value === 'flow') {
        res = await workerApi.incomeFlows(param);
      } else if (currentTab.value === 'recharge') {
        res = await workerApi.rechargeRecords(param);
      } else {
        res = await workerApi.withdrawRecords(param);
      }
      const rows = res.data?.list || [];
      total.value = Number(res.data?.total || 0);
      records.value = reset ? rows : records.value.concat(rows);
      pageNum.value = nextPageNum;
    } finally {
      loadingMore.value = false;
    }
  }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    await loadProfile();
    await loadRecords();
  }

  function switchTab(tab) {
    currentTab.value = tab;
    records.value = [];
    total.value = 0;
    loadRecords(true);
  }

  function loadMore() {
    if (!hasMore.value || loadingMore.value) return;
    loadRecords(false);
  }

  function recordKey(item) {
    return item.flowId || item.rechargeId || item.withdrawId || item.bizNo || item.requestNo || item.orderNo;
  }

  function recordTitle(item) {
    if (currentTab.value === 'flow') return item.remark || '资金流水';
    if (currentTab.value === 'recharge') return item.payStatus === 1 ? '微信充值成功' : '微信充值';
    return '提现申请';
  }

  function amountClass(item) {
    if (currentTab.value === 'withdraw') return 'minus';
    if (currentTab.value === 'flow' && item.direction === 2) return 'minus';
    return 'plus';
  }

  function amountText(item) {
    const prefix = amountClass(item) === 'minus' ? '-' : '+';
    return `${prefix}¥${formatMoney(item.amount)}`;
  }

  function recordMeta(item) {
    if (currentTab.value === 'flow') return `余额 ¥${formatMoney(item.balanceAfter)}`;
    if (currentTab.value === 'recharge') return item.payStatus === 1 ? `余额 ¥${formatMoney(item.balanceAfter)}` : '待支付';
    return `到账 ¥${formatMoney(item.transferAmount || item.amount)}`;
  }

  function canReceive(item) {
    return currentTab.value === 'withdraw' && item.status === 1 && item.transferPackageInfo;
  }

  async function confirmReceipt(item) {
    if (typeof wx === 'undefined' || !wx.requestMerchantTransfer) {
      uni.showToast({ icon: 'none', title: '当前微信版本不支持确认收款' });
      return;
    }
    try {
      await new Promise((resolve, reject) => {
        wx.requestMerchantTransfer({
          mchId: item.transferMchId,
          appId: wx.getAccountInfoSync().miniProgram.appId,
          package: item.transferPackageInfo,
          success: resolve,
          fail: reject,
        });
      });
      uni.showLoading({ title: '正在查询结果' });
      await workerApi.refreshWithdraw({ token: token(), withdrawId: item.withdrawId });
      uni.hideLoading();
      uni.showToast({ title: '收款处理中' });
      loadRecords(true);
      loadProfile();
    } catch (e) {
      uni.hideLoading();
      uni.showToast({ icon: 'none', title: '收款未完成' });
    }
  }

  function openRecharge() {
    rechargeAmount.value = '';
    rechargePopup.value?.open();
  }

  function bindOpenId() {
    // #ifdef MP-WEIXIN
    return new Promise((resolve, reject) => {
      uni.login({
        provider: 'weixin',
        success: async (loginRes) => {
          if (!loginRes.code) {
            reject(new Error('未获取到微信登录code'));
            return;
          }
          try {
            await workerApi.bindWechatOpenId({ token: token(), code: loginRes.code });
            resolve();
          } catch (e) {
            reject(e);
          }
        },
        fail: reject,
      });
    });
    // #endif
    return Promise.resolve();
  }

  function closeRecharge() {
    rechargePopup.value?.close();
  }

  async function submitRecharge() {
    if (!rechargeAmount.value || Number(rechargeAmount.value) <= 0) {
      uni.showToast({ icon: 'none', title: '请输入充值金额' });
      return;
    }
    rechargeLoading.value = true;
    try {
      await bindOpenId();
      const res = await workerApi.rechargePrepay({ token: token(), amount: Number(rechargeAmount.value) });
      const pay = res.data || {};
      await new Promise((resolve, reject) => {
        uni.requestPayment({ ...pay, success: resolve, fail: reject });
      });
      if (pay.orderNo) await workerApi.rechargeRefresh({ token: token(), orderNo: pay.orderNo });
      uni.showToast({ title: '充值成功' });
      closeRecharge();
      currentTab.value = 'recharge';
      load();
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '充值未完成' });
    } finally {
      rechargeLoading.value = false;
    }
  }

  onLoad((option = {}) => {
    if (['flow', 'recharge', 'withdraw'].includes(option.tab)) {
      currentTab.value = option.tab;
    }
  });

  onShow(load);
  onReachBottom(loadMore);
</script>

<style>
  .page { min-height: 100vh; padding: 0 28rpx 48rpx; box-sizing: border-box; background: linear-gradient(180deg, #f1fff7 0%, #f7f2e5 45%, #f7f7f7 100%); }
  .balance-card { position: relative; overflow: hidden; margin-top: 20rpx; padding: 42rpx 34rpx; border-radius: 34rpx; color: #fff; background: linear-gradient(135deg, #1f2c24 0%, #49633c 58%, #d9a826 100%); box-shadow: 0 18rpx 42rpx rgba(51, 73, 42, .22); }
  .balance-orbit { position: absolute; right: -48rpx; top: -54rpx; width: 180rpx; height: 180rpx; border: 26rpx solid rgba(255,255,255,.18); border-radius: 50%; }
  .balance-label { display: block; font-size: 26rpx; opacity: .78; }
  .balance-value { position: relative; z-index: 1; display: block; margin-top: 12rpx; font-size: 68rpx; font-weight: 900; }
  .balance-actions { display: flex; gap: 20rpx; margin-top: 30rpx; }
  button { margin: 0; }
  .primary, .secondary { flex: 1; height: 76rpx; line-height: 76rpx; border-radius: 38rpx; font-size: 28rpx; }
  .primary { color: #fff; background: #18a95d; }
  .secondary { color: #1f2c24; background: rgba(255,255,255,.76); }
  .tabs { display: flex; margin-top: 26rpx; padding: 8rpx; border-radius: 28rpx; background: #fff; box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab { flex: 1; padding: 20rpx 0; text-align: center; color: #7d8a80; border-radius: 20rpx; font-size: 26rpx; font-weight: 700; }
  .tab.active { color: #fff; background: linear-gradient(135deg, #1f2c24, #49633c); font-weight: 900; }
  .record-list { margin-top: 22rpx; }
  .record-card { margin-bottom: 18rpx; padding: 26rpx; border-radius: 26rpx; background: #fff; box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .record-main, .record-meta { display: flex; justify-content: space-between; align-items: center; }
  .record-title { display: block; color: #26342b; font-size: 29rpx; font-weight: 800; }
  .record-time, .record-meta { margin-top: 10rpx; color: #8b998f; font-size: 23rpx; }
  .record-amount { font-size: 32rpx; font-weight: 800; }
  .record-amount.plus { color: #159447; }
  .record-amount.minus { color: #d94830; }
  .status { padding: 4rpx 12rpx; border-radius: 999rpx; color: #8a5a00; background: #fff1c2; }
  .receive-btn { width: 100%; height: 68rpx; line-height: 68rpx; margin-top: 18rpx; border-radius: 34rpx; color: #fff; background: linear-gradient(135deg, #18c879, #0fab60); font-size: 26rpx; }
  .empty { margin-top: 140rpx; text-align: center; color: #9b917f; }
  .load-more { text-align: center; color: #188e50; font-size: 24rpx; font-weight: 800; padding: 20rpx 0 4rpx; }
  .popup { width: 620rpx; padding: 36rpx; border-radius: 30rpx; background: #fff; box-sizing: border-box; }
  .popup-title { display: block; margin-bottom: 22rpx; font-size: 34rpx; font-weight: 800; color: #2e2a21; }
  input { height: 86rpx; padding: 0 22rpx; border-radius: 18rpx; background: #f6f2ea; box-sizing: border-box; }
  .full { width: 100%; margin-top: 26rpx; }
  .cancel { margin-top: 16rpx; height: 72rpx; line-height: 72rpx; border-radius: 36rpx; color: #827865; background: #f4f1ea; }
</style>
