<template>
  <view class="doc-page">
    <view class="doc-title">{{ productName }}隐私政策</view>
    <view class="doc-date">更新日期：2026年8月14日</view>
    <view class="doc-content">
      <text class="doc-text">本政策适用于{{ companyName }}通过{{ productName }}小程序向您提供的产品和服务。我们重视您的个人信息保护，将依照法律法规要求收集、使用、保存和保护您的个人信息。</text>

      <text class="doc-heading">一、我们收集的信息</text>
      <text class="doc-text">为完成登录、扫码投递、上门回收、环保金查询与提现、骑手取货、设备运维、订单记录和业务统计，我们可能收集您的手机号码、验证码校验结果、账号角色、微信 OpenID、设备编号、设备地址、模糊地理位置、订单信息、上传图片、操作时间和操作日志等信息。</text>

      <text class="doc-heading">二、权限使用说明</text>
      <text class="doc-text">相机权限用于扫码识别回收机、拍摄回收或运维凭证；相册权限用于选择订单、反馈或设备相关图片；模糊位置权限用于查询附近回收点、辅助填写地址和匹配服务范围。上述权限不会默认开启，只有在您使用对应功能时才会向您申请。</text>

      <text class="doc-heading">三、信息使用目的</text>
      <text class="doc-text">我们使用相关信息用于身份校验、订单履约、资金与环保金记录、设备管理、订单追溯、运营统计、异常排查、服务通知和法律法规要求的安全管理。未经您授权，我们不会将您的个人信息用于与本小程序服务无关的用途。</text>

      <text class="doc-heading">四、信息保存和保护</text>
      <text class="doc-text">我们会采取合理的技术和管理措施保护您的个人信息，防止未经授权的访问、泄露、篡改或丢失。我们仅在实现服务目的所必需的期间内保存您的个人信息，法律法规另有规定的除外。</text>

      <text class="doc-heading">五、信息共享</text>
      <text class="doc-text">除法律法规规定、监管要求、业务安全需要或取得您明确授权外，我们不会向无关第三方共享您的个人信息。如涉及短信、支付、地图、对象存储等第三方服务能力，我们将要求相关方依法保护您的个人信息。</text>

      <text class="doc-heading">六、您的权利</text>
      <text class="doc-text">您可以通过微信系统设置管理相机、相册、位置等授权。您也可以依法要求查询、更正或删除您的个人信息。关闭相关权限可能导致扫码、拍照、定位等功能无法正常使用，但不影响其他非相关功能。</text>

      <text class="doc-heading">七、联系我们</text>
      <text class="doc-text">如您对本隐私政策或个人信息处理有疑问、意见或建议，可通过{{ productName }}小程序内提供的联系方式与{{ companyName }}联系。</text>
    </view>
  </view>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { onShow } from '@dcloudio/uni-app';
  import { getCachedBrandConfig, refreshBrandConfig } from '@/lib/brand-config';

  const brand = ref(getCachedBrandConfig());
  const companyName = computed(() => brand.value.brandName || '本服务运营方');
  const productName = computed(() => brand.value.customerHomeTitle || brand.value.brandName || '回收服务');

  async function loadBrandConfig() {
    brand.value = await refreshBrandConfig();
  }

  onShow(loadBrandConfig);
</script>

<style>
  .doc-page { min-height: 100vh; padding: 40rpx 34rpx 70rpx; box-sizing: border-box; background: #f6faf7; }
  .doc-title { color: #173d2b; font-size: 38rpx; font-weight: 900; line-height: 54rpx; }
  .doc-date { margin-top: 12rpx; color: #8c9b93; font-size: 24rpx; }
  .doc-content { margin-top: 30rpx; padding: 34rpx 30rpx; border-radius: 24rpx; background: #fff; box-shadow: 0 16rpx 46rpx rgba(32, 78, 52, .08); }
  .doc-heading { display: block; margin-top: 30rpx; color: #193e2d; font-size: 30rpx; font-weight: 800; line-height: 46rpx; }
  .doc-heading:first-child { margin-top: 0; }
  .doc-text { display: block; margin-top: 16rpx; color: #4f6258; font-size: 28rpx; line-height: 48rpx; text-align: justify; }
</style>
