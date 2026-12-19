<template>
  <view class="page">
    <view class="tabs">
      <view v-for="(tab, index) in tabs" :key="tab" class="tab" :class="{ active: currentTab === index }" @click="switchTab(index)">
        {{ tab }}
      </view>
    </view>

    <view v-if="orders.length" class="order-list">
      <view v-for="order in orders" :key="order.orderType + '-' + order.orderId" class="order-card">
        <view class="card-head">
          <view>
            <text class="type-tag" :class="orderTypeClass(order)">{{ orderTypeName(order) }}</text>
            <text class="order-no">订单编号：{{ order.orderNo || '-' }}</text>
            <text class="order-time">下单时间：{{ order.orderTime || '-' }}</text>
          </view>
          <view class="status-group">
            <text class="status" :class="statusClass(order)">{{ order.statusName || '-' }}</text>
          </view>
        </view>

        <view class="amount-row">
          <text class="amount-label">{{ order.orderType === 2 ? '订单金额（展示）' : '订单金额' }}</text>
          <text class="amount">¥{{ formatAmount(order.totalAmount) }}</text>
        </view>
        <view v-if="order.hasDeduct" class="deduct-row">
          <text>异常扣减</text>
          <text>-¥{{ formatAmount(order.deductAmount) }}</text>
        </view>

        <view class="info-grid">
          <view class="info-row"><text>站点</text><text>{{ order.site || order.fullAddress || order.deviceCode || '-' }}</text></view>
          <view class="info-row"><text>订单类型</text><text>{{ orderTypeName(order) }}</text></view>
          <view v-if="order.orderType !== 2" class="info-row"><text>协议金额</text><text>¥{{ formatAmount(order.agreementAmount || order.totalAmount) }}</text></view>
          <view class="info-row"><text>投递类型</text><text>{{ order.publicBenefitName || (order.orderType === 2 ? '线下结算' : '非公益') }}</text></view>
          <view class="info-row"><text>订单备注</text><text>{{ order.remark || '' }}</text></view>
          <view v-if="order.appointmentTime" class="info-row"><text>预约时间</text><text>{{ order.appointmentTime }}</text></view>
          <view v-if="order.workerName" class="info-row"><text>骑手</text><text>{{ order.workerName }} {{ order.workerPhone || '' }}</text></view>
        </view>

        <view class="detail-panel">
          <view class="detail-title">订单详情</view>
          <view v-for="detail in order.details" :key="detail.typeCode || detail.typeName" class="detail-item">
            <view class="detail-row">
              <text>{{ detail.typeName || '-' }} {{ formatQuantity(detail) }}{{ detail.unit || '' }}</text>
              <text>¥{{ formatAmount(detail.amount) }}</text>
            </view>
            <view v-if="order.orderType === 2 && (detail.imageUrls || []).length" class="img-list detail-img-list">
              <image v-for="(img, imgIndex) in detail.imageUrls" :key="imgIndex" class="img-item" :src="img" mode="aspectFill" @click="previewImage(detail.imageUrls, imgIndex)" />
            </view>
          </view>
        </view>

        <view v-if="order.orderType === 1 && (order.imageUrls || []).length" class="detail-panel">
          <view class="detail-title">物品照片</view>
          <view class="img-list">
            <image v-for="(img, imgIndex) in order.imageUrls" :key="imgIndex" class="img-item" :src="img" mode="aspectFill" @click="previewImage(order.imageUrls, imgIndex)" />
          </view>
        </view>

        <button v-if="currentTab === 1 && order.canCancel" class="cancel-btn" @click="openCancel(order)">取消订单</button>
      </view>

      <view v-if="hasMore" class="load-more" @click="loadMore">{{ loadingMore ? '加载中...' : '加载更多' }}</view>
    </view>
    <view v-else class="empty">暂无订单</view>

    <view v-if="cancelVisible" class="mask">
      <view class="cancel-panel">
        <text class="panel-title">请选择取消原因</text>
        <radio-group @change="cancelReason = $event.detail.value">
          <label v-for="reason in cancelReasons" :key="reason" class="reason"><radio :value="reason" />{{ reason }}</label>
        </radio-group>
        <view class="panel-actions">
          <button @click="cancelVisible = false">不取消了</button>
          <button class="confirm" :disabled="!cancelReason" @click="submitCancel">确认取消</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { ref } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const tabs = ['回收机投递', '上门回收', '交投点订单'];
  const cancelReasons = ['填写有误已重新下单', '与骑手协商取消', '等待时间太长', '回收价格太低', '已通过其他渠道处理', '其他'];
  const orders = ref([]);
  const currentTab = ref(0);
  const pageNum = ref(1);
  const hasMore = ref(true);
  const loading = ref(false);
  const loadingMore = ref(false);
  const requestSeq = ref(0);
  const cancelVisible = ref(false);
  const cancelOrder = ref(null);
  const cancelReason = ref('');

  onLoad((options) => {
    const tab = options && options.tab !== undefined ? Number(options.tab) : uni.getStorageSync('customer_order_tab');
    if (tab === 0 || tab === 1 || tab === 2) currentTab.value = Number(tab);
    uni.removeStorageSync('customer_order_tab');
  });

  onShow(() => reload());

  function switchTab(tab) {
    if (currentTab.value === tab) return;
    currentTab.value = tab;
    reload();
  }

  function reload() {
    pageNum.value = 1;
    orders.value = [];
    hasMore.value = true;
    loadOrders(true);
  }

  async function loadOrders(reset = false) {
    const token = uni.getStorageSync('customer_token');
    if (!token) {
      uni.navigateTo({ url: '/pages/customer/login' });
      return;
    }
    if (loading.value && !reset) return;
    loading.value = true;
    if (!reset) loadingMore.value = true;
    const requestPageNum = reset ? 1 : pageNum.value + 1;
    const requestTab = currentTab.value;
    const seq = ++requestSeq.value;
    try {
      const res = await customerApi.orders({ token, pageNum: requestPageNum, pageSize: 10, orderType: requestTab });
      if (seq !== requestSeq.value || requestTab !== currentTab.value) return;
      const list = res.data.list || res.data.records || [];
      orders.value = requestPageNum === 1 ? list : [...orders.value, ...list];
      hasMore.value = list.length >= 10;
      pageNum.value = requestPageNum;
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载失败' });
    } finally {
      if (seq === requestSeq.value) {
        loading.value = false;
        loadingMore.value = false;
      }
    }
  }

  function loadMore() {
    if (!hasMore.value || loading.value || loadingMore.value) return;
    loadOrders();
  }

  function openCancel(order) {
    cancelOrder.value = order;
    cancelReason.value = '';
    cancelVisible.value = true;
  }

  async function submitCancel() {
    const token = uni.getStorageSync('customer_token');
    await customerApi.doorOrderCancel({ token, orderId: cancelOrder.value.orderId, cancelReason: cancelReason.value });
    uni.showToast({ icon: 'success', title: '已取消' });
    cancelVisible.value = false;
    reload();
  }

  function formatAmount(value) {
    const number = Number(value || 0);
    return floorTwo(number);
  }

  function floorTwo(value) {
    return (Math.floor(Number(value || 0) * 100) / 100).toFixed(2);
  }

  function previewImage(urls, index) {
    uni.previewImage({ urls, current: urls[index] });
  }

  function formatQuantity(detail) {
    const value = detail.weight ?? detail.count ?? 0;
    if (typeof value === 'string' && value.trim() && Number.isNaN(Number(value))) {
      return value.trim();
    }
    const number = Number(value || 0);
    if (Number.isNaN(number)) return '-';
    if (detail.typeCode === 0 || detail.unit === '个') {
      return Math.trunc(number).toString();
    }
    return floorTwo(number);
  }

  function statusClass(order) {
    if (order.orderType === 0 && order.customerStatus !== undefined && order.customerStatus !== null) {
      const status = Number(order.customerStatus);
      if (status === 1) return 'waiting';
      if (status === 2) return 'locked';
      if (status === 3) return 'done';
      return 'pending';
    }
    if (order.statusName === '已取消') return 'locked';
    return order.statusName === '已完成' || order.statusName === '已确认' ? 'done' : 'pending';
  }

  function orderTypeName(order) { return order.orderType === 2 ? '交投点订单' : currentTab.value === 0 ? (order.deliveryType || '回收机投递') : '上门回收'; }
  function orderTypeClass(order) { return order.orderType === 2 ? 'depot' : currentTab.value === 1 ? 'door' : 'device'; }
</script>

<style>
  .page { min-height: 100vh; background: #f6f8f6; padding: 20rpx 0 130rpx; color: #1f2c24; }
  .tabs { display: flex; position: sticky; top: 0; z-index: 10; margin: 0 24rpx; padding: 8rpx; border-radius: 24rpx; background: rgba(255,255,255,.96); box-shadow: 0 12rpx 30rpx rgba(74, 90, 68, .08); }
  .tab { flex: 1; text-align: center; padding: 20rpx 0; font-size: 26rpx; color: #738074; border-radius: 18rpx; font-weight: 800; }
  .tab.active { color: #fff; font-weight: 900; background: #3a9a62; box-shadow: 0 8rpx 18rpx rgba(58, 154, 98, .18); }
  .order-list { padding: 20rpx 22rpx; }
  .order-card { margin-bottom: 20rpx; padding: 26rpx; background: #fff; border-radius: 26rpx; box-shadow: 0 10rpx 28rpx rgba(74, 90, 68, .07); border: 1rpx solid #e8eee9; }
  .card-head { display: flex; justify-content: space-between; gap: 18rpx; align-items: flex-start; }
  .type-tag { display: inline-block; margin-bottom: 12rpx; padding: 5rpx 14rpx; border-radius: 999rpx; font-size: 21rpx; font-weight: 900; }
  .type-tag.device { color: #1f7a4d; background: #e4f1e8; }
  .type-tag.door { color: #b85e16; background: #fff1df; }
  .type-tag.depot { color: #087682; background: #e2f7f8; }
  .order-no, .order-time { display: block; color: #314037; font-size: 25rpx; line-height: 1.7; }
  .order-time { color: #8a968e; }
  .status-group { display: flex; flex-direction: column; align-items: flex-end; gap: 8rpx; flex: 0 0 auto; }
  .status { padding: 8rpx 16rpx; border-radius: 999rpx; font-size: 23rpx; font-weight: 800; }
  .status.pending { background: #fff1bf; color: #b27600; }
  .status.waiting { background: #e7f0ff; color: #2765c6; }
  .status.locked { background: #ffe8df; color: #c64a23; }
  .status.done { background: #e4f5e9; color: #1f7a4d; }
  .amount-row { margin-top: 22rpx; padding: 22rpx; border-radius: 20rpx; background: #f3f8f4; display: flex; justify-content: space-between; align-items: center; }
  .amount-label { color: #718077; font-size: 25rpx; }
  .amount { color: #17251c; font-size: 40rpx; font-weight: 900; }
  .deduct-row { display: flex; justify-content: space-between; align-items: center; margin-top: 10rpx; padding: 16rpx 20rpx; border-radius: 16rpx; background: #fff7f1; color: #bd4d1b; font-size: 25rpx; font-weight: 700; }
  .info-grid { padding: 20rpx 0 4rpx; }
  .info-row { display: flex; justify-content: space-between; gap: 28rpx; padding: 8rpx 0; font-size: 25rpx; color: #435147; }
  .info-row text:first-child { flex: 0 0 130rpx; color: #8a968e; }
  .info-row text:last-child { flex: 1; text-align: right; word-break: break-all; }
  .detail-panel { margin-top: 16rpx; padding-top: 18rpx; border-top: 2rpx solid #edf1ee; }
  .detail-title { margin-bottom: 10rpx; color: #26342b; font-size: 26rpx; font-weight: 800; }
  .img-list { display: flex; flex-wrap: wrap; gap: 14rpx; }
  .img-item { width: 150rpx; height: 150rpx; border-radius: 14rpx; }
  .detail-item { padding: 8rpx 0; }
  .detail-img-list { margin-top: 10rpx; }
  .detail-row { display: flex; justify-content: space-between; gap: 18rpx; padding: 9rpx 0; color: #5f6e64; font-size: 25rpx; }
  .cancel-btn { margin-top: 24rpx; height: 68rpx; line-height: 68rpx; color: #fff; background: #d95b35; border-radius: 34rpx; font-size: 25rpx; }
  .load-more { text-align: center; padding: 28rpx; color: #1f7a4d; font-size: 28rpx; font-weight: 800; }
  .empty { display: flex; justify-content: center; align-items: center; height: 420rpx; color: #8a968e; font-size: 30rpx; }
  .mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; background: rgba(0,0,0,.45); display: flex; align-items: flex-end; z-index: 100; }
  .cancel-panel { width: 100%; padding: 34rpx; background: #fff; border-radius: 28rpx 28rpx 0 0; box-sizing: border-box; }
  .panel-title { display: block; margin-bottom: 20rpx; font-size: 32rpx; font-weight: 700; }
  .reason { display: block; padding: 20rpx 0; font-size: 28rpx; }
  .panel-actions { display: flex; gap: 20rpx; margin-top: 20rpx; }
  .panel-actions button { flex: 1; border-radius: 40rpx; }
  .panel-actions .confirm { background: #f2ae1c; color: #fff; }
</style>
