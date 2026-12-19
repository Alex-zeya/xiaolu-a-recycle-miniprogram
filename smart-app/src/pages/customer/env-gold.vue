<template>
  <view class="eco-page wallet">
    <view class="asset-card eco-card">
      <view class="vault">
        <image class="coins" src="/static/images/eco/coin.png" mode="aspectFit" />
        <view class="asset-head">
          <text class="asset-label">环保金余额</text>
          <text class="detail-link" @click="goDetail">查看明细 ›</text>
        </view>
        <view class="balance-row"><text class="balance">{{ totalBalance }}</text></view>
        <text class="rate-text">1 环保金 = 1 元</text>
      </view>
      <view class="asset-split">
        <view><text>可提现</text><text class="split-amount">{{ balance }}</text></view>
        <view><text>暂不可提现</text><text class="split-amount">{{ lockedAmount }}</text></view>
        <view><text>提现中</text><text class="split-amount">{{ withdrawingAmount }}</text></view>
      </view>
      <text class="lock-tip">暂不可提现金额在箱体取货完成或异常处理完成后释放</text>
      <text v-if="Number(lockedAmount) > 0" class="lock-tip">近{{ withdrawProtectHours }}小时投递收益或异常申报处理中订单暂不可提现</text>
      <text v-if="Number(withdrawingAmount) > 0" class="lock-tip">提现中金额已冻结，到账或失败退回后会自动更新</text>
      <view v-if="pendingConfirmWithdraw?.transferPackageInfo" class="pending-receipt" @click="confirmPendingReceipt">
        <view>
          <text class="pending-title">有一笔待确认收款</text>
          <text class="pending-sub">{{ money(pendingConfirmWithdraw.amount) }}元微信提现待确认</text>
        </view>
        <text class="pending-btn">去确认</text>
      </view>
    </view>

    <view class="eco-card form-card">
      <view class="form-head">
        <view class="field-label">兑换金额</view>
        <text class="rule-link" @click="showWithdrawRules">提现规则</text>
      </view>
      <view class="amount-input-row">
        <input v-model="amount" class="amount-input" type="digit" placeholder="输入兑换金额" @input="onAmountInput" />
        <text class="all-btn" @click="fillAll">全部兑换</text>
      </view>
    </view>

    <button class="eco-primary submit-btn" :disabled="!canSubmit" :loading="submitting" @click="submitExchange">{{ submitting ? '提交中' : '确认兑换' }}</button>

    <view v-if="rulesVisible" class="rule-mask" @click="rulesVisible = false">
      <view class="rule-panel" @click.stop>
        <view class="rule-title">提现规则</view>
        <view class="rule-list">
          <view v-for="(rule, index) in withdrawRules" :key="index" class="rule-item">
            <text class="rule-index">{{ index + 1 }}.</text>
            <text class="rule-text">{{ rule }}</text>
          </view>
        </view>
        <button class="eco-primary rule-confirm" @click="rulesVisible = false">知道了</button>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const defaultWithdrawAuditTemplateId = import.meta.env.VITE_WITHDRAW_AUDIT_TEMPLATE_ID || '';
  const withdrawAuditTemplateId = ref(getCachedBrandConfig().customerWithdrawAuditTemplateId || defaultWithdrawAuditTemplateId);

  const balance = ref('0.00');
  const amount = ref('');
  const submitting = ref(false);
  const totalBalance = ref('0.00');
  const lockedAmount = ref('0.00');
  const withdrawingAmount = ref('0.00');
  const withdrawProtectHours = ref(48);
  const withdrawMinAmount = ref(0.1);
  const withdrawMaxAmount = ref(200);
  const withdrawAutoAuditAmount = ref(0.1);
  const servicePhone = ref('');
  const pendingConfirmWithdraw = ref(null);
  const rulesVisible = ref(false);
  const promptedWithdrawIds = new Set();

  const exchangeAmount = computed(() => Number(amount.value || 0));
  const canSubmit = computed(() => !submitting.value && exchangeAmount.value > 0 && exchangeAmount.value <= Number(balance.value));
  const withdrawArrivalRule = computed(() => {
    if (withdrawMinAmount.value > withdrawAutoAuditAmount.value) {
      return '到账时间：提现申请平台将在48小时内审核，审核通过后会发送订阅消息提醒收款。';
    }
    if (withdrawAutoAuditAmount.value >= withdrawMaxAmount.value) {
      return `到账时间：单笔提现金额不高于${money(withdrawAutoAuditAmount.value)}元时，提交后可按页面提示确认收款。`;
    }
    return `到账时间：单笔提现金额不高于${money(withdrawAutoAuditAmount.value)}元时，提交后可按页面提示确认收款；超过${money(withdrawAutoAuditAmount.value)}元的提现申请平台将在48小时内审核，审核通过后会发送订阅消息提醒收款。`;
  });
  const withdrawRules = computed(() => [
    `可提现额度：当前可提现环保金为${balance.value}元，暂不可提现金额在保护期结束或异常处理完成后释放。`,
    '提现次数：每日最多可提交10次。',
    '提现时间：每日00:00-24:00可提交。',
    withdrawArrivalRule.value,
    `提现金额：单笔提现${money(withdrawMinAmount.value)}-${money(withdrawMaxAmount.value)}元${withdrawMinAmount.value > 0.1 ? `，${money(withdrawMinAmount.value)}元以下可联系客服处理，客服电话${servicePhone.value || '以设置页为准'}` : ''}。`,
    '提现失败：微信确认超时、审核拒绝或打款失败，金额将退回账户。',
  ]);

  function token() {
    return uni.getStorageSync('customer_token');
  }

  onShow(loadBalance);

  async function loadBalance() {
    if (!token()) {
      uni.navigateTo({ url: '/pages/customer/login' });
      return;
    }
    refreshBrandConfig().then(config => {
      withdrawAuditTemplateId.value = config.customerWithdrawAuditTemplateId || defaultWithdrawAuditTemplateId;
    });
    const res = await customerApi.envGold({ token: token(), pageNum: 1, pageSize: 1 });
    totalBalance.value = money(res.data?.packetAmount || 0);
    balance.value = money(res.data?.withdrawableAmount || res.data?.balance || 0);
    lockedAmount.value = money(res.data?.withdrawLockedAmount || res.data?.pendingAmount || 0);
    withdrawingAmount.value = money(res.data?.frozenAmount || 0);
    withdrawProtectHours.value = Number(res.data?.withdrawProtectHours || 48);
    withdrawMinAmount.value = Number(res.data?.withdrawMinAmount || 0.1);
    withdrawMaxAmount.value = Number(res.data?.withdrawMaxAmount || 200);
    withdrawAutoAuditAmount.value = Number(res.data?.withdrawAutoAuditAmount || 0.1);
    servicePhone.value = res.data?.servicePhone || '';
    pendingConfirmWithdraw.value = res.data?.pendingConfirmWithdraw || null;
    if (pendingConfirmWithdraw.value?.transferPackageInfo && !promptedWithdrawIds.has(pendingConfirmWithdraw.value.withdrawId)) {
      promptedWithdrawIds.add(pendingConfirmWithdraw.value.withdrawId);
      setTimeout(() => promptPendingReceipt(pendingConfirmWithdraw.value), 300);
    }
  }

  function confirmPendingReceipt() {
    if (pendingConfirmWithdraw.value) {
      confirmReceipt(pendingConfirmWithdraw.value, false, true);
    }
  }

  function promptPendingReceipt(withdraw) {
    uni.showModal({
      title: '待确认收款',
      content: `你有一笔${money(withdraw.amount)}元微信提现待确认收款，请及时确认。`,
      confirmText: '去确认',
      cancelText: '稍后',
      success: (res) => {
        if (res.confirm) {
          confirmReceipt(withdraw, false, true);
        }
      },
    });
  }

  function goDetail() {
    uni.navigateTo({ url: '/pages/customer/env-gold-detail' });
  }

  function showWithdrawRules() {
    rulesVisible.value = true;
  }

  function money(value) { return Number(value || 0).toFixed(2); }

  function normalizeAmount(value) {
    let text = String(value || '').replace(/[^0-9.]/g, '');
    const firstDot = text.indexOf('.');
    if (firstDot >= 0) {
      text = text.slice(0, firstDot + 1) + text.slice(firstDot + 1).replace(/\./g, '');
    }
    if (text.includes('.')) {
      const parts = text.split('.');
      text = `${parts[0]}.${parts[1].slice(0, 2)}`;
    }
    if (text.startsWith('00') && !text.startsWith('0.')) {
      text = String(Number(text));
    }
    return text;
  }

  function onAmountInput(e) {
    let text = normalizeAmount(e.detail.value);
    const limit = Number(balance.value || 0);
    if (Number(text || 0) > limit) {
      text = money(limit);
    }
    amount.value = text;
    return text;
  }

  function fillAll() {
    const available = Math.min(Number(balance.value), withdrawMaxAmount.value);
    if (available < withdrawMinAmount.value) {
      uni.showToast({ icon: 'none', title: '当前暂无可兑换环保金' });
      return;
    }
    amount.value = money(available);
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
            await customerApi.bindWechatOpenId({ token: token(), code: loginRes.code });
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

  async function confirmReceipt(withdraw, silentFail = false, showFailDetail = false) {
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
      await customerApi.envGoldExchangeRefresh({ token: token(), withdrawId: withdraw.withdrawId });
      uni.hideLoading();
      uni.showToast({ title: '收款处理中' });
      pendingConfirmWithdraw.value = null;
      loadBalance();
      return true;
    } catch (e) {
      uni.hideLoading();
      console.error('requestMerchantTransfer failed', e);
      if (!silentFail) {
        const errMsg = e?.errMsg || e?.message || '';
        if (showFailDetail && errMsg) {
          const content = errMsg.includes('timeout') ? '微信确认收款拉起超时，请在真机微信中确认收款。' : errMsg;
          uni.showModal({ title: '收款未完成', content, showCancel: false });
        } else {
          uni.showToast({ icon: 'none', title: '收款未完成' });
        }
      }
      return false;
    }
  }

  async function submitExchange() {
    if (!canSubmit.value) return;
    submitting.value = true;
    uni.showLoading({ title: '提交中' });
    try {
      await requestWithdrawAuditSubscribe();
      await bindOpenId();
      const res = await customerApi.envGoldExchange({ token: token(), amount: exchangeAmount.value });
      uni.hideLoading();
      const withdraw = res.data || {};
      if (withdraw.transferPackageInfo) {
        await confirmReceipt(withdraw);
      } else {
        const content = withdraw.status === 0 ? '提现申请已提交，请等待后台审核。' : '提现申请已提交，可在明细中查看记录。';
        uni.showModal({ title: '提交成功', content, showCancel: false });
      }
      amount.value = '';
      loadBalance();
    } catch (e) {
      uni.hideLoading();
      uni.showToast({ icon: 'none', title: e?.data?.msg || e?.message || '兑换失败' });
    } finally {
      submitting.value = false;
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
</script>

<style scoped>
  .wallet { background: linear-gradient(#fff5d6, #f8f7f1 580rpx); padding: 26rpx var(--eco-gutter) calc(58rpx + env(safe-area-inset-bottom)); }
  .asset-card { padding: 0 30rpx 30rpx; }
  .vault { position: relative; margin: 0 -30rpx; padding: 26rpx 34rpx 40rpx; background: linear-gradient(136deg, #ffeba4, #ffcf68); border-radius: 32rpx 32rpx 0 0; color: #493213; }
  .vault::after { content: ''; position: absolute; bottom: -1px; left: 0; right: 0; height: 14rpx; background: radial-gradient(circle at 50% 100%, white 10rpx, transparent 11rpx) 0 0 / 30rpx 100% repeat-x; }
  .asset-head, .form-head, .pending-receipt { display: flex; justify-content: space-between; align-items: center; }
  .asset-label { font-size: 30rpx; font-weight: 600; }
  .detail-link { color: #533812; font-size: 26rpx; padding: 10rpx 18rpx; background: #fff5cc; border-radius: 28rpx; }
  .coins { position: absolute; width: 190rpx; height: 190rpx; bottom: 10rpx; right: 28rpx; }
  .balance-row { margin: 14rpx 0 4rpx; line-height: 1.25; max-width: 67%; overflow-wrap: anywhere; }
  .balance { font-size: 76rpx; font-weight: 700; }
  .rate-text { color: #745124; font-size: 24rpx; }
  .asset-split { margin: 32rpx 0 22rpx; border-bottom: 1px dashed #e0e1d6; padding-bottom: 26rpx; text-align: center; display: flex; }
  .asset-split view { flex: 1; display: flex; flex-direction: column; gap: 2rpx; min-width: 0; font-size: 25rpx; color: #616958; }
  .split-amount { color: #243f39; font-size: 34rpx; font-weight: 650; overflow-wrap: anywhere; }
  .lock-tip { display: block; margin-top: 10rpx; color: #616958; font-size: 24rpx; }
  .pending-receipt { margin-top: 24rpx; padding: 20rpx; border-radius: 24rpx; background: #fff5c5; color: var(--eco-ink); }
  .pending-title { font-size: 29rpx; font-weight: 600; }
  .pending-sub { display: block; margin-top: 4rpx; font-size: 24rpx; }
  .pending-btn { border-radius: 44rpx; padding: 12rpx 22rpx; background: var(--eco-accent); color: white; font-size: 26rpx; }
  .form-card { padding: 30rpx; margin-top: 24rpx; }
  .field-label { font-size: 31rpx; font-weight: 650; }
  .rule-link, .all-btn { color: var(--eco-accent); font-weight: 600; font-size: 26rpx; }
  .amount-input-row { margin-top: 24rpx; padding: 0 24rpx; display: flex; align-items: center; background: var(--eco-canvas); border-radius: 22rpx; }
  .amount-input { height: 116rpx; font-size: 38rpx; flex: 1; min-width: 0; }
  .submit-btn { margin-top: 48rpx; }
  .rule-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 20; padding: 40rpx; background: rgba(17, 29, 23, .48); display: flex; align-items: center; justify-content: center; box-sizing: border-box; }
  .rule-panel { width: 100%; max-height: 78vh; overflow-y: auto; padding: 36rpx 30rpx 30rpx; border-radius: 30rpx; background: #fff; box-shadow: 0 24rpx 70rpx rgba(0, 0, 0, .2); box-sizing: border-box; }
  .rule-title { color: #172a20; font-size: 34rpx; font-weight: 650; text-align: center; }
  .rule-list { margin-top: 30rpx; }
  .rule-item { display: flex; align-items: flex-start; padding: 18rpx 0; border-bottom: 2rpx solid #f0f4ef; }
  .rule-item:last-child { border-bottom: none; }
  .rule-index { width: 44rpx; flex-shrink: 0; color: #1275c3; font-size: 27rpx; font-weight: 650; line-height: 40rpx; }
  .rule-text { flex: 1; color: #39433c; font-size: 27rpx; line-height: 40rpx; }
  .rule-confirm { margin-top: 30rpx; }
</style>
