<template>
  <view class="page">
    <view v-if="cards.length === 0" class="empty-card">
      <text class="empty-title">暂无银行卡</text>
      <text class="empty-desc">绑定本人银行卡后可兑换环保金</text>
    </view>
    <view v-for="card in cards" :key="card.cardId" class="bank-card">
      <view class="bank-head">
        <text class="bank-name">{{ card.bankName }}</text>
        <text v-if="card.defaultFlag" class="tag">默认</text>
      </view>
      <text class="card-no">{{ card.cardNo }}</text>
      <text class="card-meta">{{ card.realName || '-' }}　{{ card.reservedPhone || '-' }}</text>
      <view class="actions">
        <text v-if="!card.defaultFlag" class="action" @click="setDefault(card.cardId)">设为默认</text>
        <text class="action danger" @click="unbind(card.cardId)">解绑</text>
      </view>
    </view>
    <button class="add-btn" @click="goBind">添加银行卡</button>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const cards = ref([]);
  function token() { return uni.getStorageSync('customer_token'); }

  async function loadCards() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/customer/login' });
      return;
    }
    const res = await customerApi.bankCardList({ token: token() });
    cards.value = res.data || [];
  }

  function goBind() { uni.navigateTo({ url: '/pages/customer/bank-card-form' }); }

  async function setDefault(cardId) {
    await customerApi.bankCardDefault({ token: token(), cardId });
    uni.showToast({ title: '已设置' });
    loadCards();
  }

  function unbind(cardId) {
    uni.showModal({ title: '解绑银行卡', content: '确认解绑该银行卡？', success: async (res) => {
      if (!res.confirm) return;
      await customerApi.bankCardUnbind({ token: token(), cardId });
      uni.showToast({ title: '已解绑' });
      loadCards();
    }});
  }

  onShow(loadCards);
</script>

<style>
  .page { min-height: 100vh; padding: 28rpx; box-sizing: border-box; background: linear-gradient(180deg, #eef8f4 0%, #fff6df 100%); }
  .empty-card { padding: 46rpx 30rpx; border-radius: 26rpx; background: rgba(255,255,255,.92); text-align: center; }
  .empty-title { display: block; color: #222; font-size: 32rpx; font-weight: 900; }
  .empty-desc { display: block; margin-top: 14rpx; color: #8b806b; font-size: 25rpx; }
  .bank-card { margin-bottom: 24rpx; padding: 32rpx; border-radius: 28rpx; background: radial-gradient(circle at 88% 16%, rgba(255,214,105,.6), rgba(255,214,105,0) 34%), linear-gradient(135deg, #1c3955, #1e7059); color: #fff; box-shadow: 0 18rpx 38rpx rgba(28, 88, 70, .18); }
  .bank-head { display: flex; justify-content: space-between; align-items: center; }
  .bank-name { font-size: 32rpx; font-weight: 900; }
  .tag { padding: 6rpx 16rpx; border-radius: 999rpx; background: rgba(255,255,255,.16); color: #ffe39a; font-size: 22rpx; }
  .card-no { display: block; margin-top: 34rpx; font-size: 38rpx; font-weight: 900; letter-spacing: 1rpx; }
  .card-meta { display: block; margin-top: 16rpx; color: rgba(255,255,255,.75); font-size: 24rpx; }
  .actions { margin-top: 26rpx; display: flex; justify-content: flex-end; gap: 26rpx; }
  .action { color: #ffe39a; font-size: 25rpx; font-weight: 800; }
  .action.danger { color: #ffd4bd; }
  .add-btn { margin-top: 40rpx; height: 92rpx; line-height: 92rpx; border-radius: 999rpx; background: linear-gradient(135deg, #ffc845, #e58a16); color: #fff; font-size: 31rpx; font-weight: 900; }
</style>
