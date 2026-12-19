<template>
  <view class="eco-page orders">
    <view class="top">
      <view class="heading-band">
        <eco-nav title="我的订单" large />
      </view>
      <view class="eco-tabs">
        <view v-for="(tab, index) in tabs" :key="tab" class="eco-tab" :class="{ 'is-selected': currentTab === index }" @tap="switchTab(index)">{{ tab }}</view>
      </view>
    </view>
    <view v-if="orders.length" class="order-list">
      <view v-for="order in orders" :key="order.orderId" class="order-card eco-card">
        <view class="summary eco-press" @tap="toggleOrder(order.orderId)">
          <view class="card-head">
            <image class="type-art" :src="icons[currentTab]" mode="aspectFit" />
            <view class="heading">
              <text class="kind">{{ orderTypeName(order) }}</text>
              <text class="order-time">{{ order.orderTime || '—' }}</text>
            </view>
            <text class="status" :class="statusClass(order)">{{ order.statusName || '—' }}</text>
          </view>
          <view class="place"><image class="location" src="/static/images/eco/pin.png" />{{ order.site || order.fullAddress || order.deviceCode || '—' }}</view>
          <view class="tear" />
          <view class="amount-row">
            <text class="amount-label">{{ order.orderType === 2 ? '线下结算金额' : '订单金额' }}</text>
            <text class="amount">¥{{ formatAmount(order.totalAmount) }}</text>
            <view class="toggle" :class="{ expanded: expandedId === order.orderId }">
              {{ expandedId === order.orderId ? '收起' : '详情' }}<view class="eco-chevron" />
            </view>
          </view>
        </view>
        <view v-if="order.hasDeduct" class="deduct-row">
          <text>异常扣减</text><text>-¥{{ formatAmount(order.deductAmount) }}</text>
        </view>
        <view v-if="expandedId === order.orderId">
          <view class="info-grid">
            <view class="info-row order-number">
              <text>订单编号</text>
              <text class="number" selectable>{{ order.orderNo || '—' }}</text>
              <button v-if="order.orderNo" class="copy-btn" aria-label="复制订单编号" @tap="copyOrderNo(order.orderNo)">复制</button>
            </view>
            <view v-if="order.orderType !== 2" class="info-row"><text>协议金额</text><text>¥{{ formatAmount(order.agreementAmount ?? order.totalAmount) }}</text></view>
            <view class="info-row"><text>投递类型</text><text>{{ order.publicBenefitName || (order.orderType === 2 ? '线下结算' : '非公益') }}</text></view>
            <view v-if="order.remark" class="info-row"><text>订单备注</text><text>{{ order.remark || '' }}</text></view>
            <view v-if="order.appointmentTime" class="info-row"><text>预约时间</text><text>{{ order.appointmentTime }}</text></view>
            <view v-if="order.workerName" class="info-row"><text>骑手</text><text>{{ order.workerName }} {{ order.workerPhone || '' }}</text></view>
          </view>

          <view v-if="order.details && order.details.length" class="detail-panel">
            <view class="detail-title">订单详情</view>
            <view v-for="detail in order.details" :key="detail.typeCode || detail.typeName" class="detail-item">
              <view class="detail-row">
                <text>{{ detail.typeName || '-' }} {{ formatQuantity(detail) }}{{ detail.unit || '' }}</text>
                <text>¥{{ formatAmount(detail.amount) }}</text>
              </view>
              <view v-if="order.orderType === 2 && (detail.imageUrls || []).length" class="img-list detail-img-list">
                <image v-for="(img, imgIndex) in detail.imageUrls" :key="imgIndex" class="img-item" :src="img" mode="aspectFill" @tap="previewImage(detail.imageUrls, imgIndex)" />
              </view>
            </view>
          </view>

          <view v-if="order.orderType === 1 && (order.imageUrls || []).length" class="detail-panel">
            <view class="detail-title">物品照片</view>
            <view class="img-list">
              <image v-for="(img, imgIndex) in order.imageUrls" :key="imgIndex" class="img-item" :src="img" mode="aspectFill" @tap="previewImage(order.imageUrls, imgIndex)" />
            </view>
          </view>
        </view>
        <button v-if="currentTab === 1 && order.canCancel" class="cancel-btn" @tap="openCancel(order)">取消订单</button>
        <button v-else-if="currentTab === 1 && order.statusName === '已完成'" class="again-btn" @tap="bookAgain(order)">再次预约</button>
      </view>

      <view v-if="hasMore" class="load-more" @tap="loadMore">{{ loadingMore ? '正在加载…' : failed ? '加载失败，点此重试' : '加载更多' }}</view>
    </view>
    <view v-else-if="loading" class="eco-empty">正在加载订单…</view>
    <view v-else-if="failed" class="eco-empty" @tap="reload">暂时无法加载订单<text class="eco-retry">重新加载</text></view>
    <view v-else class="eco-empty">
      <image src="/static/images/eco/parcel.png" class="eco-empty-art order-empty" mode="aspectFit" />
      <text>暂无{{ currentTab === 2 ? '交投点' : tabs[currentTab] }}订单</text>
      <text class="eco-retry" @tap="goHome">去首页回收</text>
    </view>

    <view v-if="cancelVisible" class="mask">
      <view class="cancel-panel">
        <text class="panel-title">请选择取消原因</text>
        <radio-group @change="cancelReason = $event.detail.value">
          <label v-for="reason in cancelReasons" :key="reason" class="reason"><radio color="#1876c1" :value="reason" />{{ reason }}</label>
        </radio-group>
        <view class="panel-actions">
          <button :disabled="cancelling" @tap="cancelVisible = false">不取消了</button>
          <button class="confirm" :disabled="!cancelReason || cancelling" :loading="cancelling" @tap="submitCancel">确认取消</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
  export default { name: 'CustomerOrders' };
</script>

<script setup>
  /* global uni */
  import { ref } from 'vue';
  import { onLoad, onShow, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app';
  import { customerApi } from '@/api/business/xhg/customer-api';

  import EcoNav from '@/components/eco-nav/index.vue';

  const icons = ['/static/images/eco/machine.png', '/static/images/eco/van.png', '/static/images/eco/store.png'];
  const expandedId = ref(null);
  const failed = ref(false);
  function toggleOrder(id) {
    expandedId.value = expandedId.value === id ? null : id;
  }
  function goHome() {
    uni.switchTab({ url: '/pages/customer/home' });
  }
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
  const cancelling = ref(false);

  onPullDownRefresh(async () => {
    try {
      if (!cancelVisible.value && !loading.value) await loadOrders(true);
    } finally {
      uni.stopPullDownRefresh();
    }
  });
  onReachBottom(() => {
    if (!failed.value && !cancelVisible.value) loadMore();
  });

  function copyOrderNo(orderNo) {
    uni.setClipboardData({
      data: String(orderNo),
      fail: () => uni.showToast({ icon: 'none', title: '请长按订单编号复制' }),
    });
  }

  function bookAgain(order) {
    const previous = order.details?.[0];
    const category = encodeURIComponent(previous?.typeName || '');
    const weight = encodeURIComponent(previous?.weight || '');
    uni.navigateTo({ url: `/pages/customer/door-recycle?category=${category}&weight=${weight}` });
  }

  onLoad((options) => {
    const index = Number(options?.tab);
    if ([0, 1, 2].includes(index)) currentTab.value = index;
  });
  onShow(() => {
    // Tab 页可能被微信保留，预约完成后的目标分类要在每次显示时读取。
    const target = uni.getStorageSync('customer_order_tab');
    if ([0, 1, 2].includes(target)) {
      currentTab.value = target;
      uni.removeStorageSync('customer_order_tab');
    }
    reload();
  });

  function switchTab(tab) {
    if (currentTab.value === tab) return;
    currentTab.value = tab;
    reload();
  }

  function reload() {
    expandedId.value = null;
    failed.value = false;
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
    loadingMore.value = !reset;
    failed.value = false;
    const requestPageNum = reset ? 1 : pageNum.value + 1;
    const requestTab = currentTab.value;
    const seq = ++requestSeq.value;
    try {
      const res = await customerApi.orders({ token, pageNum: requestPageNum, pageSize: 10, orderType: requestTab });
      if (seq !== requestSeq.value || requestTab !== currentTab.value) return;
      const list = res.data.list || res.data.records || [];
      orders.value = requestPageNum === 1 ? list : [...orders.value, ...list];
      if (reset) expandedId.value = null;
      const total = res.data.total;
      hasMore.value = list.length > 0 && (total != null ? orders.value.length < Number(total) : list.length >= 10);
      pageNum.value = requestPageNum;
    } catch (e) {
      if (seq !== requestSeq.value) return;
      failed.value = !reset || !orders.value.length;
      uni.showToast({ icon: 'none', title: reset && orders.value.length ? '刷新失败，已保留原订单' : '加载失败' });
    } finally {
      if (seq === requestSeq.value) {
        loading.value = false;
        loadingMore.value = false;
      }
    }
  }

  function loadMore() {
    if (!orders.value.length || !hasMore.value || loading.value || loadingMore.value) return;
    loadOrders();
  }

  function openCancel(order) {
    cancelOrder.value = order;
    cancelReason.value = '';
    cancelVisible.value = true;
  }

  async function submitCancel() {
    if (!cancelOrder.value || !cancelReason.value || cancelling.value) return;
    cancelling.value = true;
    try {
      const token = uni.getStorageSync('customer_token');
      await customerApi.doorOrderCancel({ token, orderId: cancelOrder.value.orderId, cancelReason: cancelReason.value });
      cancelVisible.value = false;
      uni.showToast({ icon: 'success', title: '已取消' });
      reload();
    } catch (error) {
      if (!error?.data?.msg && !error?.msg) uni.showToast({ icon: 'none', title: '取消失败，请重试' });
    } finally {
      cancelling.value = false;
    }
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
    const value = detail.weight ?? detail.count ?? detail.quantity ?? 0;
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
</script>

<style scoped>
  .order-empty { width: 236rpx; height: 236rpx; }
  .orders { padding-bottom: 40rpx; --paper: #f1f6fc; background: var(--paper); }
  .top { position: sticky; top: 0; z-index: 3; background: linear-gradient(155deg, #d8f3ff, var(--paper) 84%); padding-bottom: 6rpx; }
  .heading-band { position: relative; padding: 4rpx 0 14rpx; }
  .eco-tabs { position: relative; margin: 0 var(--eco-gutter); gap: 8rpx; background: #deebf7; padding: 8rpx; border-radius: 28rpx; }
  .eco-tab { flex: 1; color: #486580; line-height: 82rpx; font-size: 28rpx; text-align: center; }
  .eco-tab.is-selected { color: #fff; background: #146bb6; border-radius: 22rpx; }
  .eco-tab.is-selected::after { display: none; }
  .order-list { padding: 18rpx var(--eco-gutter); }
  .order-card { margin-bottom: 26rpx; padding: 28rpx 32rpx 22rpx; border-radius: 24rpx; }
  .card-head, .amount-row, .toggle, .place { display: flex; align-items: center; }
  .type-art { width: 82rpx; height: 82rpx; margin-right: 18rpx; }
  .heading { flex: 1; min-width: 0; }
  .kind { display: block; font-size: 32rpx; font-weight: 650; }
  .order-time { color: var(--eco-muted); font-size: 24rpx; }
  .status { font-size: 24rpx; font-weight: 600; padding: 7rpx 18rpx; border-radius: 12rpx; max-width: 36%; }
  .pending { background: #ffede0; color: #a34819; }
  .waiting { background: #fff2c7; color: #8a5400; }
  .locked { background: #f0f3f6; color: var(--eco-muted); }
  .done { background: #e0f8ec; color: #006f54; }
  .place { margin: 22rpx 0 26rpx; color: var(--eco-body); word-break: break-all; }
  .location { width: 32rpx; height: 32rpx; flex-shrink: 0; margin-right: 10rpx; }
  .tear { position: relative; border-top: 1px dashed #c7dceb; }
  .tear::before, .tear::after { content: ''; position: absolute; width: 32rpx; height: 32rpx; top: -16rpx; border-radius: 50%; background: var(--paper); }
  .tear::before { left: -48rpx; }
  .tear::after { right: -48rpx; }
  .amount-row { padding-top: 18rpx; }
  .amount-label, .toggle { font-size: 26rpx; color: var(--eco-muted); flex-shrink: 0; }
  .amount { font-size: 40rpx; line-height: 1.3; font-weight: 750; margin: 0 16rpx; min-width: 0; }
  .toggle { margin-left: auto; padding-right: 4rpx; }
  .toggle .eco-chevron { transform: rotate(135deg); margin-top: -6rpx; margin-left: 16rpx; }
  .expanded .eco-chevron { transform: rotate(-45deg); margin-top: 6rpx; }
  .deduct-row { display: flex; justify-content: space-between; align-items: center; margin-top: 10rpx; padding: 16rpx 20rpx; border-radius: 16rpx; background: #fff7f1; color: #bd4d1b; font-size: 25rpx; font-weight: 700; }
  .info-grid { padding: 20rpx 0 4rpx; }
  .info-row { display: flex; justify-content: space-between; gap: 28rpx; padding: 8rpx 0; font-size: 25rpx; color: #38536b; }
  .info-row > text:first-child { flex: 0 0 130rpx; color: var(--eco-muted); }
  .info-row > text:last-child { flex: 1; text-align: right; word-break: break-all; }
  .order-number { align-items: center; gap: 14rpx; padding: 0; min-height: 82rpx; }
  .number { flex: 1; min-width: 0; text-align: right; word-break: break-all; }
  .copy-btn, .again-btn { flex-shrink: 0; margin: 0; padding: 0; font-weight: 600; background: transparent; color: #0967af; font-size: 26rpx; }
  .copy-btn { min-width: 88rpx; line-height: 88rpx; }
  .again-btn { margin: 22rpx 0 0 auto; padding: 0 32rpx; width: 192rpx; line-height: 80rpx; background: #e7f4ff; border-radius: 40rpx; }
  .detail-panel { margin-top: 16rpx; padding-top: 18rpx; border-top: 2rpx solid #e7eff6; }
  .detail-title { margin-bottom: 10rpx; color: #193651; font-size: 26rpx; font-weight: 800; }
  .img-list { display: flex; flex-wrap: wrap; gap: 14rpx; }
  .img-item { width: 150rpx; height: 150rpx; border-radius: 14rpx; }
  .detail-item { padding: 8rpx 0; }
  .detail-img-list { margin-top: 10rpx; }
  .detail-row { display: flex; justify-content: space-between; gap: 18rpx; padding: 9rpx 0; color: #576f83; font-size: 25rpx; }
  .cancel-btn { margin-top: 24rpx; height: 68rpx; line-height: 68rpx; color: #fff; background: #d95b35; border-radius: 34rpx; font-size: 25rpx; }
  .load-more { text-align: center; padding: 28rpx; color: var(--eco-accent); font-size: 28rpx; font-weight: 800; }
  .mask { position: fixed; left: 0; right: 0; top: 0; bottom: var(--window-bottom, 0px); background: rgba(0,0,0,.45); display: flex; align-items: flex-end; z-index: 100; }
  .cancel-panel { width: 100%; max-height: 100%; overflow-y: auto; padding: 34rpx 34rpx calc(34rpx + env(safe-area-inset-bottom)); background: #fff; border-radius: 28rpx 28rpx 0 0; box-sizing: border-box; }
  .panel-title { display: block; margin-bottom: 20rpx; font-size: 32rpx; font-weight: 700; }
  .reason { display: block; padding: 20rpx 0; font-size: 28rpx; }
  .panel-actions { display: flex; gap: 20rpx; margin-top: 20rpx; }
  .panel-actions button { flex: 1; border-radius: 40rpx; }
  .panel-actions .confirm { background: var(--eco-accent); color: #fff; }
  .panel-actions .confirm[disabled] { color: var(--eco-muted); background: var(--eco-line); }
</style>
