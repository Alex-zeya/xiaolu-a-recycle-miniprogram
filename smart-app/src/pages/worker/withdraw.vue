<template>
  <view class="page">
    <uni-nav-bar title="申请提现" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="card">
      <view class="form-head">
        <text class="label">提现金额</text>
        <text class="rule-link" @click="showWithdrawRules">提现规则</text>
      </view>
      <view class="money-input">
        <text>¥</text>
        <input v-model="amount" type="digit" placeholder="0.00" />
      </view>
      <view class="balance-row">
        <text>当前可用余额 ¥{{ formatMoney(profile.balance) }}</text>
        <text class="all" @click="useAll">全部提现</text>
      </view>
    </view>
    <button class="submit" :disabled="loading" @click="submit">{{ loading ? '提交中...' : '提交提现申请' }}</button>
    <view v-if="rulesVisible" class="rule-mask" @click="rulesVisible = false">
      <view class="rule-panel" @click.stop>
        <view class="rule-title">提现规则</view>
        <view class="rule-list">
          <view v-for="(rule, index) in withdrawRules" :key="index" class="rule-item">
            <text class="rule-index">{{ index + 1 }}.</text>
            <text class="rule-text">{{ rule }}</text>
          </view>
        </view>
        <button class="rule-confirm" @click="rulesVisible = false">知道了</button>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const defaultWithdrawAuditTemplateId = import.meta.env.VITE_WITHDRAW_AUDIT_TEMPLATE_ID || '';
  const withdrawAuditTemplateId = ref(getCachedBrandConfig().customerWithdrawAuditTemplateId || defaultWithdrawAuditTemplateId);

  const profile = ref({});
  const amount = ref('');
  const loading = ref(false);
  const rulesVisible = ref(false);
  const feeRateText = computed(() => `${(Number(profile.value.withdrawFeeRate || 0.006) * 100).toFixed(2)}%`);
  const autoAuditAmount = computed(() => Number(profile.value.withdrawAutoAuditAmount || 0.1));
  const minWithdrawAmount = computed(() => Number(profile.value.withdrawMinAmount || 10));
  const maxWithdrawAmount = computed(() => Number(profile.value.withdrawMaxAmount || 200));
  const servicePhone = ref('');
  const withdrawArrivalRule = computed(() => {
    if (minWithdrawAmount.value > autoAuditAmount.value) {
      return '到账时间：平台将在48小时内审核，审核通过后会发送订阅消息提醒收款。';
    }
    if (autoAuditAmount.value >= maxWithdrawAmount.value) {
      return `到账时间：单次提现金额不高于${formatMoney(autoAuditAmount.value)}元时，提交后可按页面提示确认收款。`;
    }
    return `到账时间：提现金额不高于${formatMoney(autoAuditAmount.value)}元时，提交后可按页面提示确认收款；超过该金额平台将在48小时内审核，审核通过后会发送订阅消息提醒收款。`;
  });
  const withdrawSubmitNotice = computed(() => {
    if (minWithdrawAmount.value > autoAuditAmount.value) {
      return '提现申请提交后将进入平台审核；平台将在48小时内审核，审核通过后会发送订阅消息提醒收款。';
    }
    if (autoAuditAmount.value >= maxWithdrawAmount.value) {
      return '提现申请提交后可按页面提示确认收款；微信确认超时、打款失败，金额会退回账户余额。';
    }
    return '超过自动审核阈值的提现申请会进入后台审核；平台将在48小时内审核，审核通过后会发送订阅消息提醒收款。';
  });
  const withdrawRules = computed(() => [
    `可提现额度：当前可用余额为${formatMoney(profile.value.balance)}元。`,
    '提现次数：每日最多可提交10次。',
    '提现时间：每日00:00-24:00可提交。',
    `提现金额：单次提现${formatMoney(minWithdrawAmount.value)}-${formatMoney(profile.value.withdrawMaxAmount || 200)}元${minWithdrawAmount.value > 0.1 ? `，${formatMoney(minWithdrawAmount.value)}元以下可联系客服处理，客服电话${servicePhone.value || '以设置页为准'}` : ''}。`,
    withdrawArrivalRule.value,
    `手续费：提现手续费率${feeRateText.value}，不足0.01元免收。`,
    '提现失败：审核拒绝、微信确认超时或打款失败，金额将退回账户余额。',
  ]);

  function token() { return uni.getStorageSync('worker_token'); }
  function formatMoney(value) { return Number(value || 0).toFixed(2); }
  function goBack() { uni.navigateBack(); }
  function showWithdrawRules() { rulesVisible.value = true; }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    const res = await workerApi.profile({ token: token() });
    profile.value = res.data || {};
    servicePhone.value = res.data?.servicePhone || '';
    refreshBrandConfig().then(config => {
      withdrawAuditTemplateId.value = config.customerWithdrawAuditTemplateId || defaultWithdrawAuditTemplateId;
    });
  }

  function useAll() {
    amount.value = formatMoney(profile.value.balance);
  }

  async function confirmReceipt(withdraw) {
    if (!withdraw.transferPackageInfo) return false;
    if (typeof wx === 'undefined' || !wx.requestMerchantTransfer) {
      uni.showToast({ icon: 'none', title: '当前微信版本不支持确认收款' });
      return false;
    }
    try {
      await new Promise((resolve, reject) => {
        wx.requestMerchantTransfer({
          mchId: withdraw.transferMchId,
          appId: wx.getAccountInfoSync().miniProgram.appId,
          package: withdraw.transferPackageInfo,
          success: resolve,
          fail: reject,
        });
      });
      uni.showLoading({ title: '正在查询结果' });
      await workerApi.refreshWithdraw({ token: token(), withdrawId: withdraw.withdrawId });
      uni.hideLoading();
      uni.showToast({ title: '收款处理中' });
      return true;
    } catch (e) {
      uni.hideLoading();
      uni.showToast({ icon: 'none', title: '收款未完成' });
      return false;
    }
  }

  async function submit() {
    const value = Number(amount.value || 0);
    if (!value || value <= 0) {
      uni.showToast({ icon: 'none', title: '请输入提现金额' });
      return;
    }
    const minAmount = Number(profile.value.withdrawMinAmount || 10);
    const maxAmount = Number(profile.value.withdrawMaxAmount || 200);
    if (value < minAmount) {
      uni.showToast({ icon: 'none', title: `最低提现${formatMoney(minAmount)}元` });
      return;
    }
    if (value > maxAmount) {
      uni.showToast({ icon: 'none', title: `单次最多提现${formatMoney(maxAmount)}元` });
      return;
    }
    if (value > Number(profile.value.balance || 0)) {
      uni.showToast({ icon: 'none', title: '账户余额不足' });
      return;
    }
    loading.value = true;
    try {
      await requestWithdrawAuditSubscribe();
      const res = await workerApi.submitWithdraw({ token: token(), amount: value });
      const withdraw = res.data || {};
      if (withdraw.transferPackageInfo) {
        const receiptOpened = await confirmReceipt(withdraw);
        if (receiptOpened) {
          setTimeout(() => uni.redirectTo({ url: '/pages/worker/wallet?tab=withdraw' }), 600);
        }
        return;
      }
      uni.showToast({ title: '提交成功' });
      setTimeout(() => uni.navigateBack(), 600);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '提交失败' });
    } finally {
      loading.value = false;
    }
  }

  function requestWithdrawAuditSubscribe() {
    // #ifdef MP-WEIXIN
    if (!withdrawAuditTemplateId.value || !wx?.requestSubscribeMessage) return Promise.resolve();
    return new Promise((resolve) => {
      wx.requestSubscribeMessage({
        tmplIds: [withdrawAuditTemplateId.value || defaultWithdrawAuditTemplateId],
        complete: resolve,
      });
    });
    // #endif
    return Promise.resolve();
  }

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; padding: 0 30rpx 60rpx; box-sizing: border-box; background: #f6f1e8; }
  .card { margin-top: 24rpx; padding: 38rpx 32rpx; border-radius: 28rpx; background: #fff; box-shadow: 0 12rpx 30rpx rgba(92, 70, 21, .08); }
  .form-head { display: flex; align-items: center; justify-content: space-between; }
  .label { color: #6b604d; font-size: 28rpx; }
  .rule-link { color: #9b6b0a; font-size: 25rpx; font-weight: 700; }
  .money-input { display: flex; align-items: center; gap: 18rpx; margin-top: 28rpx; padding-bottom: 22rpx; border-bottom: 2rpx solid #eee6d6; color: #2e2a21; font-size: 52rpx; font-weight: 800; }
  input { flex: 1; height: 86rpx; font-size: 56rpx; font-weight: 800; }
  .balance-row { display: flex; justify-content: space-between; margin-top: 22rpx; color: #9a8f78; font-size: 25rpx; }
  .all { color: #9b6b0a; font-weight: 700; }
  .submit { height: 88rpx; line-height: 88rpx; margin-top: 24rpx; border-radius: 44rpx; color: #fff; background: #2f2a1c; font-size: 31rpx; font-weight: 700; }
  .submit[disabled] { opacity: .62; }
  .rule-mask { position: fixed; z-index: 20; left: 0; right: 0; top: 0; bottom: 0; display: flex; align-items: flex-end; background: rgba(0, 0, 0, .45); }
  .rule-panel { width: 100%; padding: 36rpx 34rpx 46rpx; border-radius: 34rpx 34rpx 0 0; background: #fffdf8; box-sizing: border-box; }
  .rule-title { color: #2f2a1c; font-size: 34rpx; font-weight: 800; text-align: center; }
  .rule-list { display: flex; flex-direction: column; gap: 18rpx; margin-top: 30rpx; }
  .rule-item { display: flex; gap: 12rpx; color: #6d6049; font-size: 26rpx; line-height: 1.55; }
  .rule-index { color: #9b6b0a; font-weight: 800; }
  .rule-text { flex: 1; }
  .rule-confirm { height: 82rpx; line-height: 82rpx; margin-top: 34rpx; border-radius: 41rpx; color: #fff; background: #2f2a1c; font-size: 29rpx; font-weight: 700; }
</style>
