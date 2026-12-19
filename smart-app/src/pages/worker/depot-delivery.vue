<template>
  <view class="page">
    <uni-nav-bar title="交投点入库" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />

    <view class="tabs">
      <view class="tab" :class="{ active: currentTab === 'create' }" @click="switchTab('create')">创建订单</view>
      <view class="tab" :class="{ active: currentTab === 'records' }" @click="switchTab('records')">订单记录</view>
    </view>

    <view v-if="currentTab === 'create'" class="content create-content">
      <view class="depot-card" @click="openDepotPopup">
        <view class="card-head">
          <view>
            <text class="card-eyebrow">当前交投点</text>
            <text class="card-title">{{ selectedDepot?.pointName || '暂无交投点' }}</text>
          </view>
          <text class="change-text">切换</text>
        </view>
        <text class="address">{{ selectedDepot?.address || '请先绑定交投点' }}</text>
        <view class="category-strip">
          <text class="strip-label">可入库品类</text>
          <text class="strip-value">{{ categorySummary }}</text>
        </view>
      </view>

      <view class="customer-box">
        <view class="section-head compact-head">
          <text class="section-title">用户手机号</text>
          <text class="section-hint">查询后继续填写</text>
        </view>
        <view class="phone-row">
          <input v-model="customerPhone" class="phone-input" type="text" inputmode="numeric" placeholder="请输入" @input="onCustomerPhoneInput" />
          <button class="query-btn" :disabled="queryingCustomer" @click="queryCustomer">查询</button>
        </view>
        <text v-if="customerInfo" class="customer-name">用户昵称：{{ customerInfo.customerName || customerInfo.nickName || customerInfo.phone }}</text>
      </view>

      <view class="detail-section">
        <view class="section-head">
          <text class="section-title">交投品类</text>
          <button class="add-small" @click="addDetail">添加品类</button>
        </view>

        <view v-for="(item, index) in detailList" :key="item.id" class="detail-card">
          <view class="detail-top">
            <view>
              <text class="detail-title">选择交投品类</text>
              <text class="detail-subtitle">{{ item.typeName || '请选择品类' }}</text>
            </view>
            <view class="detail-actions">
              <text class="image-count">{{ item.images.length }}/2</text>
              <text v-if="detailList.length > 1" class="delete-text" @click="removeDetail(index)">删除</text>
            </view>
          </view>
          <picker @change="(e) => onCategoryChange(e, index)" :range="availableCategories" range-key="typeName">
            <view class="picker-value">{{ item.typeName || '请选择品类' }}</view>
          </picker>

          <view class="input-grid">
            <view class="field">
              <text class="field-label">重量</text>
              <view class="input-with-unit"><input v-model="item.weight" type="digit" placeholder="0.00" @input="normalizeNumber(item, 'weight')" /><text>{{ item.unit || 'kg' }}</text></view>
            </view>
            <view class="field">
              <text class="field-label">单价</text>
              <view class="input-with-unit"><input v-model="item.unitPrice" type="digit" placeholder="0.00" @input="normalizeNumber(item, 'unitPrice')" /><text>元</text></view>
            </view>
          </view>

          <view class="amount-row"><text>金额</text><text>¥{{ itemAmount(item) }}</text></view>

          <view class="upload-block">
            <view class="upload-head">
              <text class="field-label">上传图片</text>
              <text class="upload-hint">每个品类 1~2 张</text>
            </view>
            <view class="upload-list">
              <view v-for="(img, imgIndex) in item.images" :key="imgIndex" class="upload-item" @click="previewImages(item, imgIndex)">
                <image class="preview" :src="img.url" mode="aspectFill" />
                <text class="del-img" @click.stop="removeImage(item, imgIndex)">x</text>
              </view>
              <view v-if="item.images.length < 2" class="upload-btn" @click="chooseImage(item)">+</view>
            </view>
          </view>
        </view>

        <button class="add-btn" @click="addDetail">继续添加交投品类</button>
      </view>
    </view>

    <view v-else class="content records-content">
      <view v-if="orders.length" class="order-list">
        <view v-for="order in orders" :key="order.deliveryId" class="order-card" @click="showDetail(order)">
          <view class="order-head">
            <view>
              <text class="order-point">{{ order.pointName }}</text>
              <text class="order-user">{{ order.customerPhone || '-' }}</text>
            </view>
            <text class="order-status" :class="order.status === 0 ? 'pending' : 'done'">{{ order.status === 0 ? '待入库' : '已入库' }}</text>
          </view>
          <view class="order-details">
            <text v-for="d in order.details || []" :key="d.typeCode">{{ d.typeName }}（{{ formatNumber(d.weight || d.count) }}{{ d.unit || '公斤' }}/{{ formatPrice(d.unitPrice) }}）</text>
          </view>
          <view class="order-foot"><text>{{ order.createTime }}</text><text>共计：¥{{ formatMoney(order.totalAmount) }}</text></view>
        </view>
      </view>
      <view v-else class="empty">暂无订单记录</view>
    </view>

    <view v-if="currentTab === 'create'" class="bottom-bar">
      <view><text class="total-label">共计</text><text class="total-value">¥{{ totalAmount }}</text></view>
      <button class="submit-btn" :disabled="submitting" @click="beforeSubmit">{{ submitting ? '提交中...' : '提交' }}</button>
    </view>

    <uni-popup ref="depotPopup" type="bottom">
      <view class="popup-panel">
        <text class="popup-title">切换交投点</text>
        <view v-for="depot in depotList" :key="depot.pointId" class="depot-option" :class="{ selected: selectedDepot?.pointId === depot.pointId }" @click="selectDepot(depot)">
          <text>{{ depot.pointName }}</text>
          <text>{{ depot.address }}</text>
        </view>
      </view>
    </uni-popup>

    <uni-popup ref="confirmPopup" type="center">
      <view class="confirm-panel">
        <text class="confirm-title">确认提交</text>
        <text class="confirm-desc">您入库的订单信息如下：</text>
        <view class="confirm-table">
          <view class="confirm-row header"><text>品类</text><text>重量/单价</text><text>金额</text></view>
          <view v-for="item in validDetails" :key="item.id" class="confirm-row"><text>{{ item.typeName }}</text><text>{{ formatNumber(item.weight) }}{{ item.unit }}/{{ formatPrice(item.unitPrice) }}</text><text>{{ itemAmount(item) }}</text></view>
        </view>
        <view class="confirm-total">共计：{{ totalAmount }}元</view>
        <text class="confirm-note">请确认入库信息准确无误后提交订单信息</text>
        <view class="confirm-actions">
          <button class="back-btn" @click="closeConfirm">返回</button>
          <button class="submit-btn compact" :disabled="submitting" @click="submitDelivery">提交</button>
        </view>
      </view>
    </uni-popup>

    <uni-popup ref="detailPopup" type="center">
      <view class="confirm-panel" v-if="detailData">
        <text class="confirm-title">交投点订单</text>
        <text class="confirm-desc">{{ detailData.pointName }}</text>
        <text class="detail-phone">{{ detailData.customerPhone || '-' }}</text>
        <view v-for="d in detailData.details || []" :key="d.typeCode" class="record-detail">
          <text>{{ d.typeName }}（{{ formatNumber(d.weight || d.count) }}{{ d.unit || '公斤' }}/{{ formatPrice(d.unitPrice) }}）</text>
          <text>¥{{ formatMoney(d.amount) }}</text>
          <view v-if="d.images && d.images.length" class="record-images">
            <image v-for="img in d.images" :key="img.fileKey" class="record-img" :src="img.fileUrl" mode="aspectFill" />
          </view>
        </view>
        <view class="confirm-total">共计：{{ formatMoney(detailData.totalAmount) }}元</view>
        <button class="submit-btn full" @click="closeDetail">返回</button>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';

  const currentTab = ref('create');
  const depotList = ref([]);
  const selectedDepot = ref(null);
  const customerPhone = ref('');
  const customerInfo = ref(null);
  const queryingCustomer = ref(false);
  const detailList = ref([]);
  const submitting = ref(false);
  const orders = ref([]);
  const pageNum = ref(1);
  const detailData = ref(null);
  const depotPopup = ref(null);
  const confirmPopup = ref(null);
  const detailPopup = ref(null);

  const availableCategories = computed(() => selectedDepot.value?.categories || []);
  const categorySummary = computed(() => availableCategories.value.length ? availableCategories.value.map((item) => item.typeName).join('、') : '-');
  const validDetails = computed(() => detailList.value.filter((item) => hasType(item) && numberValue(item.weight) > 0 && numberValue(item.unitPrice) > 0));
  const totalAmount = computed(() => validDetails.value.reduce((sum, item) => sum + Number(itemAmount(item)), 0).toFixed(2));

  function token() { return uni.getStorageSync('worker_token'); }

  function newDetail() {
    return { id: `${Date.now()}-${Math.random()}`, typeCode: null, typeName: '', unit: '公斤', weight: '', unitPrice: '', images: [] };
  }

  onShow(() => {
    if (!token()) { uni.redirectTo({ url: '/pages/worker/login' }); return; }
    loadDepots();
    if (currentTab.value === 'records') loadOrders(true);
  });

  async function loadDepots() {
    try {
      const res = await workerApi.myDepots({ token: token() });
      depotList.value = res.data || [];
      if (!selectedDepot.value && depotList.value.length) selectDepot(depotList.value[0], false);
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载交投点失败' });
    }
  }

  function switchTab(tab) {
    currentTab.value = tab;
    if (tab === 'records') loadOrders(true);
  }

  function openDepotPopup() {
    if (!depotList.value.length) return;
    depotPopup.value?.open();
  }

  function selectDepot(depot, close = true) {
    selectedDepot.value = depot;
    detailList.value = [newDetail()];
    if (close) depotPopup.value?.close();
  }

  function onCustomerPhoneInput() {
    customerPhone.value = String(customerPhone.value || '').replace(/[^0-9]/g, '');
    customerInfo.value = null;
  }

  async function queryCustomer() {
    if (!customerPhone.value) { uni.showToast({ icon: 'none', title: '请输入用户手机号' }); return; }
    queryingCustomer.value = true;
    try {
      const res = await workerApi.queryCustomer({ token: token(), phone: customerPhone.value });
      customerInfo.value = res.data;
    } catch (e) {
      customerInfo.value = null;
    } finally {
      queryingCustomer.value = false;
    }
  }

  function onCategoryChange(e, index) {
    const cat = availableCategories.value[e.detail.value];
    if (!cat) return;
    const item = detailList.value[index];
    item.typeCode = cat.typeCode;
    item.typeName = cat.typeName;
    item.unit = cat.unit || '公斤';
  }

  function normalizeNumber(item, key) {
    item[key] = String(item[key] || '').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  }

  function numberValue(value) {
    const number = Number(value || 0);
    return Number.isFinite(number) ? number : 0;
  }

  function hasType(item) {
    return item.typeCode !== null && item.typeCode !== undefined;
  }

  function addDetail() { detailList.value.push(newDetail()); }
  function removeDetail(index) { detailList.value.splice(index, 1); if (!detailList.value.length) addDetail(); }

  async function chooseImage(item) {
    const remain = 2 - item.images.length;
    if (remain <= 0) return;
    try {
      const res = await uni.chooseImage({ count: remain, sizeType: ['compressed'], sourceType: ['album', 'camera'] });
      for (const path of res.tempFilePaths) {
        try {
          const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, { url: '/xhg/worker-app/file-upload', token: token(), formData: { token: token() } });
          const fileUrl = uploadRes.data?.fileUrl || uploadRes.data?.fileKey || uploadRes.data;
          item.images.push({ url: fileUrl || path, fileKey: uploadRes.data?.fileKey || fileUrl });
        } catch (e) {
          uni.showToast({ icon: 'none', title: '图片上传失败' });
        }
      }
    } catch (e) {}
  }

  function removeImage(item, index) { item.images.splice(index, 1); }
  function previewImages(item, index) { uni.previewImage({ urls: item.images.map((img) => img.url), current: index }); }

  function itemAmount(item) {
    return (numberValue(item.weight) * numberValue(item.unitPrice)).toFixed(2);
  }

  function validateSubmit() {
    if (!selectedDepot.value) return '请选择交投点';
    if (!customerInfo.value) return '请先查询C端用户信息';
    if (!detailList.value.length) return '请填写入库品类、重量和单价';
    const used = new Set();
    for (const item of detailList.value) {
      if (!hasType(item) || numberValue(item.weight) <= 0 || numberValue(item.unitPrice) <= 0) return '请填写入库品类、重量和单价';
      if (used.has(item.typeCode)) return '有相同品类数据，请核对后再提交';
      used.add(item.typeCode);
      if (item.images.length < 1 || item.images.length > 2) return '每个品类请上传1~2张图片';
    }
    return '';
  }

  function beforeSubmit() {
    const error = validateSubmit();
    if (error) { uni.showToast({ icon: 'none', title: error }); return; }
    confirmPopup.value?.open();
  }

  function closeConfirm() { confirmPopup.value?.close(); }

  async function submitDelivery() {
    const error = validateSubmit();
    if (error) { uni.showToast({ icon: 'none', title: error }); return; }
    submitting.value = true;
    try {
      await workerApi.createDepotDelivery({
        token: token(),
        pointId: selectedDepot.value.pointId,
        customerPhone: customerInfo.value.phone,
        details: validDetails.value.map((item) => ({
          typeCode: item.typeCode,
          weight: numberValue(item.weight),
          unitPrice: numberValue(item.unitPrice),
          imageKeys: item.images.map((img) => img.fileKey).filter(Boolean),
        })),
      });
      uni.showToast({ title: '订单已入库' });
      confirmPopup.value?.close();
      resetForm();
      currentTab.value = 'records';
      loadOrders(true);
    } catch (e) {
      uni.showToast({ icon: 'none', title: e.data?.msg || '提交失败' });
    } finally {
      submitting.value = false;
    }
  }

  function resetForm() {
    customerPhone.value = '';
    customerInfo.value = null;
    detailList.value = [newDetail()];
  }

  async function loadOrders(reset = false) {
    if (reset) pageNum.value = 1;
    try {
      const res = await workerApi.myDepotDeliveries({ token: token(), pageNum: pageNum.value, pageSize: 20 });
      orders.value = res.data?.list || [];
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载订单失败' });
    }
  }

  async function showDetail(order) {
    try {
      const res = await workerApi.depotDeliveryDetail({ token: token(), deliveryId: order.deliveryId });
      detailData.value = res.data;
      detailPopup.value?.open();
    } catch (e) {
      uni.showToast({ icon: 'none', title: '加载详情失败' });
    }
  }

  function closeDetail() { detailPopup.value?.close(); }
  function formatMoney(value) { return numberValue(value).toFixed(2); }
  function formatPrice(value) { return numberValue(value).toFixed(2); }
  function formatNumber(value) { return (Math.floor(numberValue(value) * 100) / 100).toFixed(2); }
  function goBack() { uni.navigateBack(); }
</script>

<style>
  .page { min-height: 100vh; background: linear-gradient(180deg, #edf4ef 0, #f6f8f6 120rpx, #f6f8f6 100%); color: #1f2c24; padding-bottom: 156rpx; }
  .tabs { margin: 18rpx 24rpx 0; display: flex; padding: 8rpx; background: rgba(255,255,255,.92); border-radius: 22rpx; box-shadow: 0 10rpx 28rpx rgba(41, 68, 48, .08); backdrop-filter: blur(12rpx); }
  .tab { flex: 1; height: 72rpx; line-height: 72rpx; text-align: center; border-radius: 16rpx; color: #748277; font-size: 28rpx; font-weight: 700; }
  .tab.active { background: #1f2c24; color: #fff; box-shadow: 0 8rpx 18rpx rgba(31, 44, 36, .16); }
  .content { padding: 22rpx 24rpx 0; }
  .depot-card, .customer-box, .detail-card, .order-card { background: #fff; border-radius: 20rpx; padding: 26rpx; box-shadow: 0 10rpx 26rpx rgba(41, 68, 48, .07); }
  .depot-card { border: 1rpx solid #e5ece7; }
  .card-head, .section-head, .detail-top, .order-head, .order-foot, .amount-row, .confirm-actions, .upload-head, .detail-actions { display: flex; justify-content: space-between; align-items: center; }
  .card-eyebrow { display: block; margin-bottom: 8rpx; color: #7d897f; font-size: 22rpx; font-weight: 700; letter-spacing: 0; }
  .card-title { font-size: 34rpx; font-weight: 900; color: #17251c; }
  .change-text, .delete-text { color: #16884d; font-size: 24rpx; font-weight: 800; }
  .delete-text { color: #d94830; }
  .address { display: block; margin-top: 12rpx; color: #6f7b72; font-size: 24rpx; line-height: 1.5; }
  .category-strip { margin-top: 18rpx; padding-top: 18rpx; border-top: 2rpx dashed #e5ece7; display: flex; gap: 16rpx; font-size: 24rpx; align-items: flex-start; }
  .strip-label { color: #8a968e; white-space: nowrap; }
  .strip-value { color: #24342a; font-weight: 800; }
  .customer-box, .detail-section { margin-top: 20rpx; }
  .section-title { color: #233027; font-size: 30rpx; font-weight: 900; }
  .section-hint { color: #8a968e; font-size: 22rpx; font-weight: 700; }
  .compact-head { margin-bottom: 4rpx; }
  .phone-row { display: flex; gap: 16rpx; margin-top: 16rpx; }
  .phone-input, .picker-value, .input-with-unit { background: #f6f8f6; border-radius: 14rpx; border: 2rpx solid #e3e9e5; }
  .phone-input { flex: 1; height: 76rpx; padding: 0 20rpx; font-size: 28rpx; box-sizing: border-box; }
  .query-btn, .add-small { width: 150rpx; height: 76rpx; line-height: 76rpx; border-radius: 14rpx; background: #16884d; color: #fff; font-size: 26rpx; border: 0; }
  .customer-name { display: block; margin-top: 14rpx; color: #16884d; font-size: 24rpx; font-weight: 800; }
  .add-small { width: 150rpx; height: 58rpx; line-height: 58rpx; font-size: 24rpx; }
  .detail-card { margin-top: 16rpx; border: 1rpx solid #e8eee9; }
  .detail-title, .field-label { color: #5f6e64; font-size: 24rpx; font-weight: 800; }
  .detail-subtitle { display: block; margin-top: 6rpx; color: #9aa6a0; font-size: 22rpx; }
  .detail-actions { gap: 16rpx; align-items: center; }
  .image-count { min-width: 64rpx; padding: 6rpx 12rpx; border-radius: 999rpx; background: #eef6f0; color: #16884d; font-size: 20rpx; font-weight: 900; text-align: center; }
  .picker-value { margin-top: 14rpx; padding: 20rpx; color: #26342b; font-size: 28rpx; }
  .input-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16rpx; margin-top: 18rpx; }
  .field-label { display: block; margin-bottom: 10rpx; }
  .input-with-unit { height: 72rpx; display: flex; align-items: center; padding: 0 16rpx; box-sizing: border-box; }
  .input-with-unit input { flex: 1; font-size: 28rpx; }
  .input-with-unit text { color: #7d897f; font-size: 24rpx; }
  .amount-row { margin-top: 18rpx; padding: 18rpx 0; border-top: 2rpx solid #edf1ee; border-bottom: 2rpx solid #edf1ee; color: #223027; font-size: 28rpx; font-weight: 900; }
  .upload-block { margin-top: 18rpx; }
  .upload-head { margin-bottom: 12rpx; }
  .upload-hint { color: #8a968e; font-size: 22rpx; font-weight: 700; }
  .upload-list, .record-images { display: flex; gap: 14rpx; flex-wrap: wrap; }
  .upload-item, .upload-btn, .record-img { width: 142rpx; height: 142rpx; border-radius: 14rpx; overflow: hidden; }
  .upload-item { position: relative; }
  .preview, .record-img { width: 142rpx; height: 142rpx; }
  .del-img { position: absolute; top: 6rpx; right: 6rpx; width: 34rpx; height: 34rpx; line-height: 34rpx; text-align: center; border-radius: 50%; background: rgba(0,0,0,.55); color: #fff; font-size: 20rpx; }
  .upload-btn { display: flex; align-items: center; justify-content: center; background: #f7f8f7; border: 2rpx dashed #cdd8d0; color: #92a097; font-size: 56rpx; box-sizing: border-box; }
  .add-btn { margin-top: 20rpx; width: 100%; height: 76rpx; line-height: 76rpx; border-radius: 16rpx; background: #eaf6ef; color: #16884d; font-size: 28rpx; font-weight: 900; border: 0; }
  .bottom-bar { position: fixed; left: 0; right: 0; bottom: 0; padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom)); background: rgba(255,255,255,.96); box-shadow: 0 -10rpx 28rpx rgba(41,68,48,.1); display: flex; justify-content: space-between; align-items: center; z-index: 10; backdrop-filter: blur(12rpx); }
  .total-label { display: block; color: #8a968e; font-size: 22rpx; }
  .total-value { display: block; color: #d94830; font-size: 38rpx; font-weight: 900; }
  .submit-btn { width: 220rpx; height: 82rpx; line-height: 82rpx; border-radius: 18rpx; background: linear-gradient(135deg, #16884d 0, #1e9c5c 100%); color: #fff; font-size: 30rpx; font-weight: 900; border: 0; box-shadow: 0 10rpx 22rpx rgba(22,136,77,.22); }
  .submit-btn.compact, .back-btn { width: 210rpx; }
  .submit-btn.full { width: 100%; margin-top: 20rpx; }
  .back-btn { height: 82rpx; line-height: 82rpx; border-radius: 18rpx; background: #eef2ef; color: #3d4b42; font-size: 30rpx; border: 0; }
  .popup-panel { background: #fff; border-radius: 28rpx 28rpx 0 0; padding: 30rpx 24rpx 48rpx; }
  .popup-title, .confirm-title { display: block; color: #17251c; font-size: 32rpx; font-weight: 900; text-align: center; }
  .depot-option { margin-top: 18rpx; padding: 22rpx; border-radius: 16rpx; background: #f6f8f6; color: #233027; display: flex; flex-direction: column; gap: 8rpx; font-size: 26rpx; }
  .depot-option.selected { background: #eaf6ef; color: #16884d; font-weight: 900; }
  .confirm-panel { width: 620rpx; max-height: 82vh; overflow-y: auto; background: #fff; border-radius: 24rpx; padding: 34rpx; box-sizing: border-box; }
  .confirm-desc, .confirm-note, .detail-phone { display: block; margin-top: 16rpx; color: #647267; font-size: 24rpx; line-height: 1.5; }
  .confirm-table { margin-top: 18rpx; border-top: 2rpx solid #edf1ee; }
  .confirm-row { display: grid; grid-template-columns: 1fr 1.4fr .9fr; gap: 12rpx; padding: 16rpx 0; border-bottom: 2rpx solid #edf1ee; font-size: 24rpx; color: #24342a; }
  .confirm-row.header { color: #7c8a80; font-weight: 900; }
  .confirm-total { margin-top: 18rpx; text-align: right; color: #d94830; font-size: 30rpx; font-weight: 900; }
  .confirm-actions { margin-top: 24rpx; }
  .order-card { margin-bottom: 18rpx; }
  .order-point { display: block; color: #17251c; font-size: 30rpx; font-weight: 900; }
  .order-user { display: block; color: #78867c; font-size: 24rpx; margin-top: 6rpx; }
  .order-status { border-radius: 999rpx; padding: 8rpx 16rpx; font-size: 22rpx; font-weight: 900; }
  .order-status.pending { color: #b96b00; background: #fff4df; }
  .order-status.done { color: #16884d; background: #eaf6ef; }
  .order-details { display: flex; flex-direction: column; gap: 8rpx; margin-top: 16rpx; color: #435147; font-size: 24rpx; }
  .order-foot { margin-top: 16rpx; padding-top: 14rpx; border-top: 2rpx solid #edf1ee; color: #859188; font-size: 24rpx; }
  .order-foot text:last-child { color: #d94830; font-weight: 900; }
  .empty { margin-top: 180rpx; text-align: center; color: #8a968e; font-size: 28rpx; }
  .record-detail { margin-top: 18rpx; padding-top: 18rpx; border-top: 2rpx solid #edf1ee; color: #26342b; font-size: 26rpx; display: flex; flex-direction: column; gap: 12rpx; }
</style>
