<template>
  <view class="page">
    <uni-nav-bar title="待接单" :border="false" :status-bar="true" left-icon="back" right-text="参考价格" @click-left="goBack" @click-right="openPrices" />

    <view class="workbench-hero">
      <view>
        <text class="hero-kicker">ORDER WORKBENCH</text>
        <text class="hero-title">回收任务工作台</text>
      <text class="hero-desc">箱体/上门待接单、待处理订单统一管理</text>
      </view>
      <view class="hero-count">{{ orders.length }}</view>
    </view>

    <view class="tabs">
      <view class="tab" :class="{ active: currentTab === 0 }" @click="switchTab(0)">箱体待接单</view>
      <view class="tab" :class="{ active: currentTab === 1 }" @click="switchTab(1)">上门待接单</view>
      <view class="tab" :class="{ active: currentTab === 2 }" @click="switchTab(2)">待处理</view>
    </view>

    <view v-if="loading" class="loading-state">
      <view class="loading-dot"></view>
      <text>订单查询中...</text>
    </view>
    <view v-else-if="orders.length" class="order-list">
      <view v-for="order in orders" :key="orderKey(order)" class="order-card" @click="goDetail(order)">
        <view class="card-head">
          <view>
            <text class="order-type">{{ order.orderType === 1 ? '上门回收' : '箱体回收' }}</text>
            <text class="order-no">{{ headLabel(order) }}</text>
          </view>
          <text class="status">{{ order.statusName }}</text>
        </view>

        <view v-if="order.orderType === 0" class="meta">
          <text>地址：{{ order.address || '-' }}</text>
          <text>运行时间：{{ order.runTime || '-' }}</text>
        </view>
        <view v-else class="meta">
          <text>预约时间：{{ order.appointmentTime || '-' }}</text>
          <text>上门地址：{{ order.fullAddress || order.address || '-' }}</text>
          <text>回收类型：{{ order.recycleTypes || firstDetailName(order) }}</text>
          <text v-if="order.contactPhone">联系电话：{{ order.contactName || '' }} {{ order.contactPhone }}</text>
        </view>

        <view class="details">
          <view v-for="detail in visibleDetails(order)" :key="detail.typeName" class="detail-row">
            <text>{{ detail.typeName }} <text v-if="detail.fullFlag" class="full-tag">满箱</text></text>
            <text>{{ formatQuantity(detail) }}{{ detail.unit }}</text>
            <text>¥{{ formatMoney(detail.amount) }}</text>
          </view>
        </view>
        <view v-if="(order.details || []).length > 1" class="expand" @click.stop="toggle(order)">{{ expanded[orderKey(order)] ? '收起品类' : '展开其余品类' }}</view>

        <view class="footer">
          <text class="total">共计：¥{{ formatMoney(order.totalAmount) }}</text>
          <button class="action-btn" :disabled="order.statusName === '转单中'" @click.stop="handleAction(order)">{{ order.actionName }}</button>
        </view>
      </view>
    </view>
    <view v-else class="empty">暂无{{ TAB_TITLES[currentTab.value] }}订单</view>

    <uni-popup ref="pricePopup" type="bottom">
      <view class="popup">
        <view class="popup-title">参考价格</view>
        <view v-for="price in prices" :key="price.typeCode" class="price-row">
          <text>{{ price.typeName }}</text>
          <text>¥{{ formatMoney(price.price) }}/{{ price.unit || '公斤' }}</text>
        </view>
      </view>
    </uni-popup>

    <uni-popup ref="amountPopup" type="center">
      <view class="amount-popup">
        <text class="popup-title">提交回收价格</text>
        <input v-model="submitAmount" type="digit" placeholder="请输入本单回收价格" />
        <button class="action-btn full" @click="submitPrice">提交价格</button>
        <button class="cancel-btn" @click="closeAmount">取消</button>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';

  const currentTab = ref(0);
  const orders = ref([]);
  const loading = ref(false);
  let loadSeq = 0;
  const expanded = ref({});
  const prices = ref([]);
  const pricePopup = ref(null);
  const amountPopup = ref(null);
  const priceOrder = ref(null);
  const submitAmount = ref('');
  const WORKBENCH_TABS = [2, 3, 1];
  const TAB_TITLES = ['箱体待接单', '上门待接单', '待处理'];

  function token() {
    return uni.getStorageSync('worker_token');
  }

  function formatMoney(value) {
    return Number(value || 0).toFixed(2);
  }

  function formatQuantity(detail) {
    const value = detail.weight ?? detail.count ?? 0;
    const number = Number(value || 0);
    if (detail.typeCode === 0 || detail.unit === '个') {
      return Math.trunc(number).toString();
    }
    return floorTwo(number);
  }

  function floorTwo(value) {
    return (Math.floor(Number(value || 0) * 100) / 100).toFixed(2);
  }

  function orderKey(order) {
    return `${order.orderType}-${order.orderId || order.deviceCode}`;
  }

  function firstDetailName(order) {
    return (order.details || [])[0]?.typeName || '-';
  }

  function visibleDetails(order) {
    if (expanded.value[orderKey(order)]) return order.details || [];
    return (order.details || []).slice(0, 1);
  }

  function deviceLabel(item) {
    const name = item?.deviceName || item?.siteCode || item?.deviceCode || '-';
    const siteCode = item?.siteCode;
    return name !== '-' && siteCode && siteCode !== name ? name + ' ' + siteCode : name;
  }

  function headLabel(order) {
    if (order.orderType === 0) {
      return deviceLabel(order);
    }
    return order.orderNo || '-';
  }

  async function load() {
    if (!token()) {
      uni.redirectTo({ url: '/pages/worker/login' });
      return;
    }
    const seq = ++loadSeq;
    loading.value = true;
    try {
      const res = await workerApi.workbenchOrders({ token: token(), tab: WORKBENCH_TABS[currentTab.value], pageNum: 1, pageSize: 50 });
      if (seq !== loadSeq) return;
      orders.value = res.data.list || [];
    } finally {
      if (seq === loadSeq) loading.value = false;
    }
  }

  function switchTab(tab) {
    currentTab.value = tab;
    expanded.value = {};
    load();
  }

  function toggle(order) {
    expanded.value = { ...expanded.value, [orderKey(order)]: !expanded.value[orderKey(order)] };
  }

  function goDetail(order) {
    if (!order.orderId) return;
    uni.navigateTo({ url: `/pages/worker/order-detail?orderType=${order.orderType}&orderId=${order.orderId}` });
  }

  async function openPrices() {
    uni.showLoading({ title: '查询中' });
    try {
      const res = await workerApi.referencePrices({ token: token() });
      prices.value = res.data || [];
      pricePopup.value?.open();
    } finally {
      uni.hideLoading();
    }
  }

  async function handleAction(order) {
    if (currentTab.value === 0 || currentTab.value === 1) {
      if (order.orderType === 0) {
        uni.showToast({ icon: 'none', title: '请直接前往回收机扫码取货' });
        return;
      }
      await workerApi.acceptOrder({ token: token(), orderType: order.orderType, orderId: order.orderId, deviceCode: order.deviceCode });
      uni.showToast({ title: '接单成功' });
      switchTab(2);
      return;
    }
    if (order.orderType === 0) {
      uni.scanCode({
        success: (res) => authorizeTerminalPickup(order, res.result),
        fail: () => uni.showToast({ icon: 'none', title: '请扫描终端取货二维码' }),
      });
      return;
    }
    if (order.actionName === '提交价格') {
      openAmount(order);
      return;
    }
    if (order.actionName === '支付') {
      await workerApi.payDoorOrder({ token: token(), orderId: order.orderId });
      uni.showToast({ title: '支付完成' });
      load();
      return;
    }
    const action = order.actionName === '前往回收' ? 'go' : 'contact';
    await workerApi.contactDoorOrder({ token: token(), orderId: order.orderId, action });
    if (order.actionName === '联系用户' && order.contactPhone) uni.makePhoneCall({ phoneNumber: order.contactPhone });
    load();
  }

  function parseScanResult(scanResult) {
    const value = String(scanResult || '').trim();
    const deviceMatched = value.match(/[?&](deviceCode|deviceId|deviceIdB)=([^&#]+)/);
    const timestampMatched = value.match(/[?&](timestamp|timestampB)=([^&#]+)/);
    if (!deviceMatched) return { deviceCode: value, timestamp: '' };
    try {
      return { deviceCode: decodeURIComponent(deviceMatched[2]), timestamp: timestampMatched ? decodeURIComponent(timestampMatched[2]) : '' };
    } catch (e) {
      return { deviceCode: deviceMatched[2], timestamp: timestampMatched ? timestampMatched[2] : '' };
    }
  }

  async function authorizeTerminalPickup(order, scanResult) {
    const { deviceCode, timestamp } = parseScanResult(scanResult);
    if (!deviceCode || deviceCode !== order.deviceCode) {
      uni.showToast({ icon: 'none', title: '请扫描本单回收机二维码' });
      return;
    }
    await workerApi.scanTerminalPickup({ token: token(), deviceCode, timestamp });
    uni.showToast({ title: '已授权终端' });
    load();
  }

  function openAmount(order) {
    priceOrder.value = order;
    submitAmount.value = order.totalAmount || '';
    amountPopup.value?.open();
  }

  function closeAmount() {
    amountPopup.value?.close();
  }

  async function submitPrice() {
    if (!submitAmount.value || Number(submitAmount.value) <= 0) {
      uni.showToast({ icon: 'none', title: '请输入价格' });
      return;
    }
    await workerApi.submitDoorOrderPrice({ token: token(), orderId: priceOrder.value.orderId, amount: Number(submitAmount.value) });
    uni.showToast({ title: '已提交价格' });
    amountPopup.value?.close();
    load();
  }

  function goBack() {
    uni.navigateBack();
  }

  onShow(load);
</script>

<style>
  .page { min-height: 100vh; background: linear-gradient(180deg, #f1fff7 0%, #f7f2e5 50%, #f7f7f7 100%); padding: 0 24rpx 40rpx; box-sizing: border-box; }
  .workbench-hero { position: relative; overflow: hidden; margin-top: 22rpx; padding: 34rpx 30rpx; border-radius: 32rpx; background: linear-gradient(135deg, #e6f6ff 0%, #e7ffe4 58%, #fff6d8 100%); display: flex; justify-content: space-between; align-items: center; box-shadow: 0 16rpx 36rpx rgba(77, 111, 70, .1); }
  .workbench-hero::after { content: ''; position: absolute; right: -58rpx; top: -70rpx; width: 200rpx; height: 200rpx; border-radius: 50%; background: rgba(24, 200, 121, .22); }
  .hero-kicker { display: block; color: #55ad78; font-size: 20rpx; letter-spacing: 4rpx; font-weight: 900; }
  .hero-title { display: block; margin-top: 8rpx; color: #15291d; font-size: 38rpx; font-weight: 900; }
  .hero-desc { display: block; margin-top: 10rpx; color: #718077; font-size: 24rpx; }
  .hero-count { position: relative; z-index: 1; width: 86rpx; height: 86rpx; line-height: 86rpx; text-align: center; border-radius: 28rpx; background: #fff; color: #188e50; font-size: 40rpx; font-weight: 900; box-shadow: 0 12rpx 26rpx rgba(40, 123, 70, .12); }
  .tabs { display: flex; margin-top: 24rpx; background: #fff; border-radius: 28rpx; padding: 8rpx; box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab { flex: 1; text-align: center; padding: 22rpx 0; border-radius: 22rpx; color: #7d8a80; font-size: 28rpx; font-weight: 700; }
  .tab.active { background: linear-gradient(135deg, #1f2c24, #49633c); color: #fff; font-weight: 900; }
  .loading-state { display: flex; flex-direction: column; align-items: center; gap: 18rpx; margin-top: 140rpx; color: #8b998f; font-size: 26rpx; }
  .loading-dot { width: 54rpx; height: 54rpx; border: 6rpx solid #dbe9de; border-top-color: #18a763; border-radius: 50%; animation: spin .8s linear infinite; }
  .order-list { margin-top: 24rpx; }
  .order-card { background: #fff; border-radius: 28rpx; padding: 26rpx; margin-bottom: 22rpx; box-shadow: 0 14rpx 34rpx rgba(74, 90, 68, .08); }
  .card-head, .footer, .detail-row { display: flex; justify-content: space-between; align-items: center; }
  .order-type { display: inline-block; margin-right: 14rpx; padding: 6rpx 14rpx; border-radius: 999rpx; background: #effff5; color: #188e50; font-size: 22rpx; font-weight: 800; }
  .order-no { color: #26342b; font-size: 28rpx; font-weight: 900; }
  .status { color: #188e50; background: #e8f8ef; border-radius: 999rpx; padding: 6rpx 16rpx; font-size: 22rpx; font-weight: 800; }
  .meta { display: flex; flex-direction: column; gap: 8rpx; margin-top: 18rpx; color: #758076; font-size: 24rpx; }
  .details { margin-top: 18rpx; padding-top: 12rpx; border-top: 2rpx dashed #e5efe7; }
  .detail-row { padding: 10rpx 0; color: #4b584f; font-size: 24rpx; }
  .full-tag { color: #fff; background: #e34d3d; border-radius: 8rpx; padding: 2rpx 8rpx; font-size: 20rpx; }
  .expand { color: #188e50; font-size: 24rpx; margin-top: 10rpx; font-weight: 800; }
  .footer { margin-top: 22rpx; }
  .total { color: #b07000; font-size: 30rpx; font-weight: 900; }
  .action-btn { margin: 0; padding: 0 28rpx; height: 64rpx; line-height: 64rpx; background: linear-gradient(135deg, #18c879, #0fab60); color: #fff; border-radius: 32rpx; font-size: 25rpx; font-weight: 800; }
  .action-btn[disabled] { opacity: .55; }
  .action-btn.full { width: 100%; margin-top: 24rpx; }
  .cancel-btn { margin-top: 16rpx; background: #f1f6f2; color: #748077; border-radius: 36rpx; }
  .empty { text-align: center; color: #8b998f; margin-top: 180rpx; }
  .popup { background: #fff; border-radius: 28rpx 28rpx 0 0; padding: 34rpx; max-height: 70vh; overflow: auto; }
  .popup-title { display: block; color: #29251d; font-size: 32rpx; font-weight: 800; margin-bottom: 20rpx; }
  .price-row { display: flex; justify-content: space-between; padding: 20rpx 0; border-bottom: 2rpx solid #f3ead6; color: #50483b; }
  .amount-popup { width: 600rpx; background: #fff; border-radius: 28rpx; padding: 34rpx; }
  input { height: 82rpx; background: #f7f4ee; border-radius: 18rpx; padding: 0 20rpx; margin-top: 18rpx; }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
