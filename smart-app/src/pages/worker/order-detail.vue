<template>
  <view class="page">
    <view v-if="loadError" class="error-state">
      <text class="error-title">订单加载失败</text>
      <text class="error-desc">{{ loadError }}</text>
      <button class="primary-btn" @click="goBack">返回</button>
    </view>

    <template v-else>
    <view class="title-card">
      <text class="type">{{ isDoor ? '上门回收订单' : '箱体回收订单' }}</text>
      <text class="status">{{ detail.statusName || '-' }}</text>
    </view>

    <view v-if="!isDoor" class="card">
      <text class="card-title">取货基础信息</text>
      <view class="info-row"><text>站点编码</text><text>{{ detail.siteCode || detail.deviceCode || '-' }}</text></view>
      <view class="info-row"><text>回收机地址</text><text>{{ detail.address || '-' }}</text></view>
      <view class="info-row"><text>订单编号</text><text>{{ detail.orderNo || '-' }}</text></view>
      <view class="info-row"><text>投递时间</text><text>{{ detail.orderTime || '-' }}</text></view>
      <view class="info-row"><text>完成取货时间</text><text>{{ detail.finishTime || '-' }}</text></view>
    </view>

    <view v-else class="card pickup-card">
      <text class="card-title">取货信息</text>
      <view class="info-row"><text>订单编号</text><text>{{ detail.orderNo || '-' }}</text></view>
      <view class="info-row"><text>预约时间段</text><text>{{ detail.appointmentTime || '-' }}</text></view>
      <view class="info-row"><text>上门地址</text><text>{{ detail.fullAddress || detail.address || '-' }}</text></view>
      <view class="info-row"><text>预约人</text><text>{{ detail.contactName || '-' }}</text></view>
      <view class="info-row phone-row"><text>联系电话</text><text>{{ maskedPhone }}</text><view class="phone-icon" @click="contactUser">☎</view></view>
      <view class="info-row"><text>是否需要拆机</text><text>{{ detail.needDisassemble ? '是' : '否' }}</text></view>
    </view>

    <view v-if="isDoor && !showQuotePage" class="card">
      <view class="card-head">
        <text class="card-title">预约详情</text>
        <text class="biz-type" :class="{ done: completed }">{{ reserveTag }}</text>
      </view>
      <view v-for="item in quoteItems" :key="item.uid" class="reserve-card">
        <view class="reserve-main">
          <text class="reserve-name">{{ item.typeName }}</text>
          <text class="reserve-sub">细分类型：{{ item.subTypeName || '-' }}</text>
          <text class="reserve-sub">预估重量：{{ item.weight || '-' }}</text>
        </view>
      </view>
      <view v-if="completed" class="total">本单到账：¥{{ formatMoney(detail.arrivalAmount || detail.totalAmount) }}</view>
    </view>

    <view v-if="isDoor && !showQuotePage" class="card">
      <view class="card-head">
        <text class="card-title">物品照片</text>
      </view>
      <view v-if="(detail.imageUrls || []).length" class="upload-list">
        <view v-for="(img, imgIndex) in detail.imageUrls" :key="imgIndex" class="upload-item" @click="previewDoorImage(imgIndex)">
          <image :src="img" mode="aspectFill" />
        </view>
      </view>
      <view v-else class="no-image-tip">暂无照片</view>
    </view>

    <view v-if="isDoor && showQuotePage" class="quote-page">
      <view class="card quote-card" v-for="(item, index) in quoteItems" :key="item.uid">
        <view class="quote-head">
          <text class="card-title">回收品类 {{ index + 1 }}</text>
          <view v-if="quoteItems.length > 1" class="minus" @click="removeQuoteItem(index)">－</view>
        </view>
        <view class="form-row"><text>品类</text><input v-model="item.typeName" placeholder="请输入品类" /></view>
        <view class="form-row"><text>细分类型</text><input v-model="item.subTypeName" placeholder="请输入细分类型" /></view>
        <view class="form-row"><text>重量/数量</text><input v-model="item.weight" placeholder="请输入重量或数量" /></view>
        <view class="form-row"><text>回收价格</text><input v-model="item.price" type="digit" placeholder="请输入回收价格" /></view>
        <view class="upload-list">
          <view v-for="(img, imgIndex) in item.images" :key="imgIndex" class="upload-item">
            <image :src="img.url || img.fileKey" mode="aspectFill" />
            <text class="remove-img" @click="removeImage(index, imgIndex)">×</text>
          </view>
          <view class="upload-btn" @click="chooseImage(index)">＋</view>
        </view>
      </view>

      <button class="add-btn" @click="addQuoteItem">增加品类</button>
      <view class="bottom-bar">
        <view><text class="sum-label">累计金额</text><text class="sum-money">{{ amountReady ? `¥${formatMoney(totalQuoteAmount)}` : '--元' }}</text></view>
        <button class="submit-btn" :disabled="!canSubmit" @click="submitPrice">提交价格</button>
      </view>
    </view>

    <view v-if="!isDoor" class="card">
      <text class="card-title">箱体品类结算明细</text>
      <view class="table-head"><text>品类</text><text>重量</text><text>比例</text><text>收益</text></view>
      <view v-for="item in detail.details || []" :key="item.typeName" class="table-row">
        <text>{{ item.typeName }}</text><text>{{ formatQuantity(item) }}{{ item.unit }}</text><text>{{ formatRate(item.takeOffRate) }}</text><text>¥{{ formatMoney(item.amount) }}</text>
      </view>
      <view class="total">本单总收益：¥{{ formatMoney(detail.totalAmount) }}</view>
    </view>

    <button v-if="isDoor && showContact && !showQuotePage" class="primary-btn" @click="contactUser">联系用户</button>
    <button v-if="isDoor && showTransferHelp && !showQuotePage" class="secondary-btn" @click="transferHelp">转单求助</button>
    <button v-if="isDoor && showGoRecycle && !showQuotePage" class="primary-btn" @click="goRecycle">前往回收</button>
    <button v-if="isDoor && showPay && !showQuotePage" class="primary-btn" @click="payOrder">支付</button>
    <view v-if="!isDoor" class="error-link" @click="checkError">
      <text>查看异常订单详情</text>
      <text>›</text>
    </view>
    </template>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { workerApi } from './worker-api';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';

  const detail = ref({});
  const loadError = ref('');
  const quoteItems = ref([]);
  const showQuotePage = ref(false);
  const routeOptions = ref({});
  const isDoor = computed(() => Number(detail.value.orderType) === 1);
  const completed = computed(() => Number(detail.value.status) === 3);
  const reserveTag = computed(() => detail.value.statusName || (completed.value ? '已支付' : '待处理'));
  const showContact = computed(() => isDoor.value && Number(detail.value.status) === 1);
  const showTransferHelp = computed(() => isDoor.value && Number(detail.value.status) === 2);
  const showGoRecycle = computed(() => isDoor.value && Number(detail.value.status) === 2 && !completed.value);
  const showPay = computed(() => isDoor.value && Number(detail.value.status) === 6);
  const maskedPhone = computed(() => maskPhone(detail.value.contactPhone));
  const totalQuoteAmount = computed(() => quoteItems.value.reduce((sum, item) => sum + Number(item.price || 0), 0));
  const amountReady = computed(() => quoteItems.value.length > 0 && quoteItems.value.every((item) => item.price !== '' && Number(item.price) > 0));
  const canSubmit = computed(() => amountReady.value);

  function formatMoney(value) { return Number(value || 0).toFixed(2); }
  function formatRate(value) { return `${(Number(value || 0) * 100).toFixed(0)}%`; }
  function formatQuantity(item) {
    const value = item.weight ?? item.count ?? 0;
    const number = Number(value || 0);
    if (item.typeCode === 0 || item.unit === '个') return Math.trunc(number).toString();
    return floorTwo(number);
  }
  function floorTwo(value) { return (Math.floor(Number(value || 0) * 100) / 100).toFixed(2); }
  function maskPhone(phone) { return phone ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : '-'; }
  function makeUid() { return `${Date.now()}-${Math.random().toString(16).slice(2)}`; }

  function normalizeQuoteItem(item = {}) {
      return {
        uid: makeUid(),
        typeName: item.typeName || detail.value.recycleTypes || detail.value.recycleCategory || '台式电脑',
        subTypeName: item.subTypeName || '',
        weight: item.weight || item.count || detail.value.weightRange || '',
        price: item.price || '',
        limitPrice: item.limitPrice || item.maxPrice || null,
        images: item.images || [],
      };
  }

  function initQuoteItems() {
    quoteItems.value = (detail.value.details || []).map(normalizeQuoteItem);
    if (!quoteItems.value.length) quoteItems.value = [normalizeQuoteItem()];
  }

  async function load(options) {
    routeOptions.value = options || routeOptions.value;
    const token = uni.getStorageSync('worker_token');
    loadError.value = '';
    try {
      const res = await workerApi.orderDetail({ token, orderType: Number(routeOptions.value.orderType), orderId: Number(routeOptions.value.orderId) });
      if (!res || !res.data) {
        loadError.value = '订单不存在或已失效';
        return;
      }
      detail.value = res.data || {};
      initQuoteItems();
      showQuotePage.value = Number(detail.value.status) === 5;
    } catch (e) {
      loadError.value = e?.data?.msg || e?.message || '订单不存在或已失效';
    }
  }

  async function contactUser() {
    await workerApi.contactDoorOrder({ token: uni.getStorageSync('worker_token'), orderId: detail.value.orderId, action: 'contact' });
    detail.value.status = 2;
    detail.value.statusName = '前往回收';
    if (detail.value.contactPhone) uni.makePhoneCall({ phoneNumber: detail.value.contactPhone });
  }

  async function goRecycle() {
    await workerApi.contactDoorOrder({ token: uni.getStorageSync('worker_token'), orderId: detail.value.orderId, action: 'go' });
    detail.value.status = 5;
    detail.value.statusName = '待提交价格';
    showQuotePage.value = true;
  }

  async function transferHelp() {
    await workerApi.transferDoorOrder({ token: uni.getStorageSync('worker_token'), orderId: detail.value.orderId });
    uni.showToast({ title: '已转单求助' });
    detail.value.status = 7;
    detail.value.statusName = '转单中';
  }

  function addQuoteItem() { quoteItems.value.push(normalizeQuoteItem({ typeName: '', subTypeName: '', weight: '', price: '' })); }
  function removeQuoteItem(index) { quoteItems.value.splice(index, 1); }
  function removeImage(index, imgIndex) { quoteItems.value[index].images.splice(imgIndex, 1); }

  function chooseImage(index) {
    uni.chooseImage({ count: 3, sizeType: ['compressed'], sourceType: ['album', 'camera'] }).then(async (res) => {
      for (const path of res.tempFilePaths) {
        try {
          const uploadRes = await fileApi.upload(path, FILE_FOLDER_TYPE_ENUM.COMMON.value, {
            url: '/xhg/worker-app/file-upload',
            token: uni.getStorageSync('worker_token'),
            formData: { token: uni.getStorageSync('worker_token') },
          });
          quoteItems.value[index].images.push({ fileKey: uploadRes.data?.fileKey || uploadRes.data, url: path });
        } catch (e) {
          quoteItems.value[index].images.push({ fileKey: path, url: path });
        }
      }
    }).catch(() => {});
  }

  async function submitPrice() {
    if (!canSubmit.value) {
      uni.showToast({ icon: 'none', title: '请填写价格' });
      return;
    }
    uni.showModal({
      title: '确认提交',
      content: `确认品类、重量、报价无误？本单累计金额 ¥${formatMoney(totalQuoteAmount.value)}`,
      success: async (res) => {
        if (!res.confirm) return;
        const details = quoteItems.value.map((item) => ({
          typeName: item.typeName,
          subTypeName: item.subTypeName,
          weight: item.weight,
          price: Number(item.price),
          limitPrice: Number(item.limitPrice),
          images: item.images,
        }));
        await workerApi.submitDoorOrderPrice({ token: uni.getStorageSync('worker_token'), orderId: detail.value.orderId, amount: totalQuoteAmount.value, details });
        uni.showToast({ title: '已提交价格' });
        detail.value.status = 6;
        detail.value.statusName = '待支付';
        detail.value.totalAmount = totalQuoteAmount.value;
        detail.value.arrivalAmount = totalQuoteAmount.value;
        showQuotePage.value = false;
      },
    });
  }

  async function payOrder() {
    await workerApi.payDoorOrder({ token: uni.getStorageSync('worker_token'), orderId: detail.value.orderId });
    uni.showToast({ title: '支付完成' });
    detail.value.status = 3;
    detail.value.statusName = '已支付';
  }

  function checkError() {
    uni.navigateTo({ url: `/pages/worker/special-report-related?orderId=${detail.value.orderId}` });
  }

  function previewDoorImage(index) {
    const urls = detail.value.imageUrls || [];
    uni.previewImage({ urls, current: urls[index] });
  }

  onLoad(load);
</script>

<style>
  .page { min-height: 100vh; background: #f6f3ea; padding: 24rpx 24rpx 220rpx; box-sizing: border-box; }
  .error-state { margin-top: 160rpx; padding: 40rpx 32rpx; border-radius: 24rpx; background: #fff; text-align: center; box-shadow: 0 12rpx 30rpx rgba(91, 72, 24, .08); }
  .error-title { display: block; color: #2c281f; font-size: 34rpx; font-weight: 800; }
  .error-desc { display: block; margin-top: 12rpx; color: #8f8065; font-size: 26rpx; }
  .title-card { padding: 34rpx; border-radius: 28rpx; background: linear-gradient(135deg, #2f2819, #6a551d); color: #fff; display: flex; justify-content: space-between; align-items: center; }
  .type { font-size: 36rpx; font-weight: 800; }
  .status, .biz-type { padding: 8rpx 18rpx; border-radius: 999rpx; background: rgba(255,255,255,.16); font-size: 24rpx; }
  .card { margin-top: 22rpx; background: #fff; border-radius: 24rpx; padding: 28rpx; box-shadow: 0 12rpx 30rpx rgba(91, 72, 24, .08); }
  .card-head, .quote-head { display: flex; justify-content: space-between; align-items: center; }
  .card-title { display: block; color: #2c281f; font-size: 30rpx; font-weight: 800; margin-bottom: 18rpx; }
  .biz-type { background: #e8f7e9; color: #288248; }
  .info-row { display: flex; justify-content: space-between; align-items: center; gap: 24rpx; padding: 14rpx 0; color: #61594a; font-size: 25rpx; }
  .info-row text:first-child { color: #9c8f72; flex-shrink: 0; }
  .info-row text:nth-child(2) { text-align: right; flex: 1; }
  .phone-icon { width: 56rpx; height: 56rpx; line-height: 56rpx; text-align: center; border-radius: 50%; background: #f2ae1c; color: #fff; font-size: 28rpx; }
  .reserve-card { padding: 22rpx; border-radius: 20rpx; background: #fffaf0; border: 2rpx solid #f4e4bd; }
  .reserve-name { display: block; color: #2c281f; font-size: 30rpx; font-weight: 800; }
  .reserve-sub { display: block; margin-top: 10rpx; color: #8f8065; font-size: 24rpx; }
  .quote-card { padding-bottom: 30rpx; }
  .minus { width: 46rpx; height: 46rpx; line-height: 42rpx; text-align: center; border-radius: 50%; background: #ffe4df; color: #d94836; font-size: 34rpx; }
  .form-row { display: flex; justify-content: space-between; align-items: center; gap: 24rpx; padding: 14rpx 0; color: #61594a; font-size: 26rpx; }
  input { flex: 1; height: 76rpx; padding: 0 20rpx; background: #f7f4ee; border-radius: 18rpx; text-align: right; }
  .limit-tip { display: block; text-align: right; color: #c27600; font-size: 22rpx; }
  .upload-list { display: flex; flex-wrap: wrap; gap: 16rpx; margin-top: 18rpx; }
  .upload-item, .upload-btn { position: relative; width: 154rpx; height: 154rpx; border-radius: 18rpx; overflow: hidden; background: #f8f4ea; }
  .upload-item image { width: 100%; height: 100%; }
  .upload-btn { display: flex; align-items: center; justify-content: center; border: 2rpx dashed #e0c06f; color: #c27600; font-size: 54rpx; }
  .remove-img { position: absolute; right: 0; top: 0; width: 38rpx; height: 38rpx; line-height: 34rpx; text-align: center; color: #fff; background: rgba(0,0,0,.55); border-radius: 0 0 0 16rpx; }
  .add-btn, .primary-btn, .error-btn, .submit-btn { margin-top: 32rpx; background: #f2ae1c; color: #fff; border-radius: 44rpx; }
  .secondary-btn { margin-top: 22rpx; background: #fff; color: #8a6400; border: 2rpx solid #e0c06f; border-radius: 44rpx; }
  .error-link { margin-top: 24rpx; padding: 28rpx; border-radius: 24rpx; background: #fff; display: flex; justify-content: space-between; align-items: center; color: #3f3520; font-size: 28rpx; font-weight: 700; box-shadow: 0 12rpx 30rpx rgba(91, 72, 24, .08); }
  .no-image-tip { color: #a39472; font-size: 24rpx; }
  .bottom-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 999; padding: 20rpx 24rpx calc(44rpx + env(safe-area-inset-bottom)); background: #fff; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 -10rpx 30rpx rgba(91, 72, 24, .1); }
  .sum-label { display: block; color: #8f8065; font-size: 22rpx; }
  .sum-money { display: block; color: #bd7600; font-size: 38rpx; font-weight: 800; }
  .submit-btn { margin: 0; width: 260rpx; }
  .submit-btn[disabled] { opacity: .45; }
  .table-head, .table-row { display: grid; grid-template-columns: 1.1fr .9fr .7fr .9fr; gap: 10rpx; align-items: center; }
  .table-head { padding: 16rpx 0; color: #a39472; font-size: 23rpx; border-bottom: 2rpx solid #f4ecd9; }
  .table-row { padding: 18rpx 0; color: #4e4738; font-size: 24rpx; border-bottom: 2rpx dashed #f3ead6; }
  .total { margin-top: 24rpx; text-align: right; color: #bd7600; font-size: 32rpx; font-weight: 800; }
</style>
