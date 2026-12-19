<template>
  <view class="eco-page container">
    <view class="record-entry" @click="goRecord"><image src="/static/images/eco/mail.png" class="mail" mode="aspectFit" />我的反馈记录<view class="eco-chevron"></view></view>
    <view class="response-form">
      <uni-forms ref="formRef" :label-width="100" :modelValue="form" label-position="top" :rules="rules">
        <view class="smart-form-group">
          <view class="smart-form-group-title"> 反馈内容 </view>
          <view class="smart-form-group-content">
            <uni-forms-item label="意见反馈：" name="feedbackContent" required>
              <uni-easyinput type="textarea" trim="all" v-model="form.feedbackContent" placeholder="请输入意见或建议" />
            </uni-forms-item>
            <uni-forms-item label="相关图片：" name="unifiedSocialCreditCode">
              <uni-file-picker
                limit="9"
                title="最多选择 9 张图片"
                @delete="onDeleteFile"
                v-model="feedbackFile"
                @select="onSelectFile"
              ></uni-file-picker>
            </uni-forms-item>
          </view>
        </view>
      </uni-forms>

      <view class="bottom-button">
        <button class="smart-form-submit-btn" type="default" @click="cancel">取消</button>
        <button class="smart-form-submit-btn" type="primary" @click="submit">提交反馈</button>
      </view>
    </view>
  </view>
</template>

<script setup>
  import { reactive, ref } from 'vue';
  import { fileApi } from '@/api/support/file-api';
  import { FILE_FOLDER_TYPE_ENUM } from '@/constants/support/file-const';
  import _ from 'lodash';
  import { feedbackApi } from './feedback-api';

  // --------------------- 表单 ---------------------

  const defaultFormData = {
    feedbackContent: '',
    feedbackAttachment: [],
  };
  let form = reactive({ ...defaultFormData });
  const feedbackFile = ref([]);

  const rules = {
    feedbackContent: {
      rules: [{ required: true, errorMessage: '请输入反馈意见' }],
    },
  };

  // --------------------- 文件 ---------------------
  function onSelectFile(param) {
    let tempFilePaths = param.tempFilePaths;
    for (const tempFilePath of tempFilePaths) {
      upload(tempFilePath);
    }

    console.log(param, 2);
    console.log(feedbackFile, 2);
  }

  async function upload(tempFilePath) {
    try {
      uni.showLoading({ title: '上传中' });
      let res = await fileApi.upload(tempFilePath, FILE_FOLDER_TYPE_ENUM.FEEDBACK.value, {
        url: '/xhg/customer-app/file-upload',
        token: uni.getStorageSync('customer_token'),
        formData: { token: uni.getStorageSync('customer_token') },
      });
      res.data.tempFilePath = tempFilePath;
      form.feedbackAttachment.push(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      uni.hideLoading();
    }
  }

  function onDeleteFile(param) {
    if (!param.tempFilePath) {
      return;
    }
    _.remove(form.feedbackAttachment, (e) => e.tempFilePath === param.tempFilePath);
  }

  // ----------------------- 表单操作 ------------------------

  const formRef = ref();

  // 取消
  function cancel() {
    close();
    uni.navigateBack();
  }

  // 确定
  function submit() {
    formRef.value
      .validate()
      .then(async () => {
        uni.showLoading({ title: '提交中' });
        try {
          const feedbackAttachment = form.feedbackAttachment.map((file) => file.fileKey || file.fileUrl).filter(Boolean).join(',');
          await feedbackApi.addFeedback({ token: uni.getStorageSync('customer_token'), feedbackContent: form.feedbackContent, feedbackAttachment });
          uni.showModal({
            title: '提交成功',
            content: '感谢您的反馈，我们会尽快处理。',
            showCancel: false,
            success: () => uni.redirectTo({ url: '/pages/support/feedback/feedback-list' }),
          });
        } catch (error) {
          console.error(error);
        } finally {
          uni.hideLoading();
        }
      })
      .catch((error) => {
        console.log('error', error);
        uni.showToast({ title: '参数验证错误，请仔细填写表单数据!', icon: 'none' });
      });
  }

  function goRecord() {
    uni.navigateTo({ url: '/pages/support/feedback/feedback-list' });
  }
</script>

<style scoped>
  .container { background: #fffbf1; padding: 0 30rpx calc(180rpx + env(safe-area-inset-bottom)); }
  .record-entry { display: flex; align-items: center; gap: 24rpx; padding: 16rpx 32rpx; border-radius: 32rpx; background: #ffecba; font-size: 32rpx; font-weight: 650; color: #51411c; }
  .eco-chevron { margin-left: auto; }
  .mail { width: 148rpx; height: 140rpx; }
  .container .response-form { padding: 0; }
  .response-form .smart-form-group { margin: 24rpx 0; padding: 12rpx 0 30rpx; background: #fff; border-radius: 30rpx; }
  .response-form .smart-form-group-title { box-sizing: border-box; color: var(--eco-ink); font-size: 36rpx; padding: 20rpx 30rpx; line-height: 1.4; height: auto; font-weight: 700; text-indent: 0; }
  .response-form .smart-form-group-content { padding: 0 30rpx; }
  .response-form .bottom-button { position: fixed; display: flex; left: 0; right: 0; bottom: 0; height: auto; padding: 22rpx 30rpx calc(32rpx + env(safe-area-inset-bottom)); box-sizing: border-box; background: #fffbf1; z-index: 2; gap: 20rpx; }
  .bottom-button .smart-form-submit-btn { margin: 0; height: 94rpx; line-height: 94rpx; flex: 1; color: #31584b; background: #e6f1eb; border-radius: 48rpx; font-size: 30rpx; font-weight: 600; }
  .bottom-button .smart-form-submit-btn[type="primary"] { background: var(--eco-accent); color: #fff; flex: 1.8; }
</style>
