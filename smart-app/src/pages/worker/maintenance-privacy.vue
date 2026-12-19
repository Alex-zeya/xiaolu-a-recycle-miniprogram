<template>
  <view class="page">
    <uni-nav-bar title="隐私政策" :border="false" :status-bar="true" left-icon="back" @click-left="goBack" />
    <view class="card">
      <text class="title">隐私政策</text>
      <text class="paragraph">我们仅在运维故障处理所需范围内使用账号、设备、定位地址、现场图片和操作记录，用于工单分派、故障处理、服务审计和安全追溯。</text>
      <text class="paragraph">上传的现场图片仅用于确认设备故障、挂起原因和维修结果。退出登录后，本机将清除当前登录态。</text>
    </view>
  </view>
</template>

<script setup>
  function goBack() { uni.navigateBack(); }
</script>

<style>
  .page { min-height: 100vh; background: #f6f1e6; padding: 0 24rpx 40rpx; box-sizing: border-box; }
  .card { margin-top: 22rpx; padding: 30rpx; border-radius: 22rpx; background: #fff; box-shadow: 0 14rpx 30rpx rgba(92,70,21,.08); }
  .title { display: block; color: #29251d; font-size: 34rpx; font-weight: 900; margin-bottom: 24rpx; }
  .paragraph { display: block; color: #5f5645; font-size: 27rpx; line-height: 46rpx; margin-bottom: 18rpx; }
</style>
