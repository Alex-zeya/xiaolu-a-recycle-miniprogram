<template>
  <view class="page">
    <view class="glow glow-left"></view>
    <view class="glow glow-right"></view>
    <view class="asset-card">
      <view class="asset-head">
        <text class="asset-label">当前账户环保金</text>
        <text class="detail-link" @click="goDetail">明细 ></text>
      </view>
      <view class="balance-row"><text class="balance">{{ totalBalance }}</text></view>
      <text class="rate-text">1环保金=1元人民币</text>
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

    <view class="form-card">
      <view class="form-head">
        <view class="field-label">兑换金额</view>
        <text class="rule-link" @click="showWithdrawRules">提现规则</text>
      </view>
      <view class="amount-input-row">
        <input v-model="amount" class="amount-input" type="digit" placeholder="填写想要兑换提现的金额" @input="onAmountInput" />
        <text class="all-btn" @click="fillAll">全部兑换</text>
      </view>
    </view>

    <button class="submit-btn" :class="{ enabled: canSubmit }" :disabled="!canSubmit" :loading="submitting" @click="submitExchange">{{ submitting ? '提交中' : '确认兑换' }}</button>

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

<style>
  .page { position: relative; min-height: 100vh; overflow: hidden; background: linear-gradient(180deg, #eef8f4 0%, #fff6df 52%, #f5f1e8 100%); padding: 26rpx; box-sizing: border-box; }
  .glow { position: absolute; width: 300rpx; height: 300rpx; border-radius: 50%; filter: blur(6rpx); opacity: .42; pointer-events: none; }
  .glow-left { left: -140rpx; top: 70rpx; background: #85d8b6; }
  .glow-right { right: -120rpx; top: 220rpx; background: #ffd46b; }
  .asset-card { position: relative; padding: 38rpx 34rpx; border-radius: 34rpx; background: radial-gradient(circle at 88% 10%, rgba(255, 214, 105, .72), rgba(255, 214, 105, 0) 38%), linear-gradient(135deg, #17382f, #1f6d58); box-shadow: 0 18rpx 42rpx rgba(33, 88, 71, .22); }
  .asset-head { display: flex; justify-content: space-between; align-items: center; }
  .asset-label { color: rgba(255,255,255,.76); font-size: 26rpx; }
  .detail-link { color: #ffe18b; font-size: 26rpx; font-weight: 800; }
  .balance-row { margin-top: 22rpx; color: #fff; }
  .balance { font-size: 86rpx; font-weight: 900; letter-spacing: -2rpx; }
  .rate-text { display: inline-block; margin-top: 14rpx; padding: 10rpx 18rpx; border-radius: 999rpx; background: rgba(255,255,255,.14); color: #ffe9a6; font-size: 24rpx; }
  .asset-split { margin-top: 26rpx; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16rpx; }
  .asset-split view { padding: 18rpx; border-radius: 18rpx; background: rgba(255, 255, 255, .58); display: grid; gap: 8rpx; }
  .asset-split text { color: #5f746b; font-size: 23rpx; }
  .asset-split .split-amount { color: #17382f; font-size: 32rpx; font-weight: 900; }
  .lock-tip { margin-top: 16rpx; display: block; color: #ffe9a6; font-size: 23rpx; }
  .pending-receipt { margin-top: 24rpx; padding: 20rpx 22rpx; border-radius: 22rpx; background: rgba(255, 225, 139, .92); display: flex; align-items: center; justify-content: space-between; box-shadow: 0 12rpx 28rpx rgba(0, 0, 0, .12); }
  .pending-title { display: block; color: #17382f; font-size: 26rpx; font-weight: 900; }
  .pending-sub { display: block; margin-top: 6rpx; color: #5f4b13; font-size: 23rpx; }
  .pending-btn { padding: 12rpx 20rpx; border-radius: 999rpx; background: #17382f; color: #ffe18b; font-size: 24rpx; font-weight: 900; }
  .form-card { position: relative; margin-top: 28rpx; padding: 34rpx 28rpx; border-radius: 28rpx; background: rgba(255,255,255,.94); box-shadow: 0 12rpx 32rpx rgba(70, 70, 45, .08); }
  .form-head { display: flex; align-items: center; justify-content: space-between; gap: 18rpx; }
  .field-label { color: #29251b; font-size: 28rpx; font-weight: 800; }
  .rule-link { flex-shrink: 0; padding: 8rpx 18rpx; border-radius: 999rpx; background: #eef8f4; color: #0b8b67; font-size: 24rpx; font-weight: 900; }
  .amount-input-row { margin-top: 18rpx; min-height: 92rpx; padding: 0 22rpx; border-radius: 18rpx; background: #f8f5eb; display: flex; align-items: center; }
  .amount-input { flex: 1; color: #2b2b25; font-size: 28rpx; }
  .all-btn { padding-left: 18rpx; color: #0b8b67; font-size: 26rpx; font-weight: 800; }
  .submit-btn { margin-top: 46rpx; height: 92rpx; line-height: 92rpx; border-radius: 999rpx; background: #d8d2c5; color: #fff; font-size: 31rpx; font-weight: 900; }
  .submit-btn.enabled { background: linear-gradient(135deg, #ffc845, #e58a16); box-shadow: 0 14rpx 28rpx rgba(214, 142, 0, .28); }
  .rule-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 20; padding: 40rpx; background: rgba(17, 29, 23, .48); display: flex; align-items: center; justify-content: center; box-sizing: border-box; }
  .rule-panel { width: 100%; max-height: 78vh; padding: 36rpx 30rpx 30rpx; border-radius: 30rpx; background: #fff; box-shadow: 0 24rpx 70rpx rgba(0, 0, 0, .2); box-sizing: border-box; }
  .rule-title { color: #172a20; font-size: 34rpx; font-weight: 900; text-align: center; }
  .rule-list { margin-top: 30rpx; }
  .rule-item { display: flex; align-items: flex-start; padding: 18rpx 0; border-bottom: 2rpx solid #f0f4ef; }
  .rule-item:last-child { border-bottom: none; }
  .rule-index { width: 44rpx; flex-shrink: 0; color: #0b8b67; font-size: 27rpx; font-weight: 900; line-height: 40rpx; }
  .rule-text { flex: 1; color: #39433c; font-size: 27rpx; line-height: 40rpx; }
  .rule-confirm { margin-top: 30rpx; width: 100%; height: 86rpx; line-height: 86rpx; border-radius: 999rpx; background: linear-gradient(135deg, #18c879, #0fab60); color: #fff; font-size: 30rpx; font-weight: 900; }
</style>
