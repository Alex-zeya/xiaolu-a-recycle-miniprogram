<template>
  <view class="container">
    <view class="record-entry" @click="goRecord">我的反馈记录</view>
    <view class="smart-form">
      <uni-forms ref="formRef" :label-width="100" :modelValue="form" label-position="left" :rules="rules">
        <view class="smart-form-group">
          <view class="smart-form-group-title"> 反馈内容 </view>
          <view class="smart-form-group-content">
            <uni-forms-item class="smart-form-item" label="意见反馈：" name="feedbackContent" required>
              <uni-easyinput type="textarea" trim="all" v-model="form.feedbackContent" placeholder="请输入 宝贵的意见和建议" />
            </uni-forms-item>
            <uni-forms-item class="smart-form-item" label="相关图片：" name="unifiedSocialCreditCode">
              <uni-file-picker
                limit="9"
                title="最多选择9个图片"
                @delete="onDeleteFile"
                v-model="feedbackFile"
                @select="onSelectFile"
              ></uni-file-picker>
            </uni-forms-item>
          </view>
        </view>
      </uni-forms>

      <view class="smart-form-submit smart-margin-top20 bottom-button">
        <button class="smart-form-submit-btn smart-margin-right20" type="default" @click="cancel">取消</button>
        <button class="smart-form-submit-btn" type="primary" @click="submit">保存</button>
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

<style lang="scss" scoped>
  .query-form-pop {
    height: 800rpx;
    overflow-y: scroll;
  }

  .bottom-button {
    position: fixed;
    bottom: 0;
  }
  .record-entry {
    margin: 20rpx 20rpx 0;
    padding: 24rpx;
    text-align: center;
    border-radius: 16rpx;
    color: #8a5a00;
    background: #fff1bf;
    font-weight: 600;
  }
</style>
