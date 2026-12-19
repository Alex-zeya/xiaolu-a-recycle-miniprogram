/*
 *  ajax请求
 *
 * @Author:    1024创新实验室-主任：卓大
 * @Date:      2022-09-06 20:46:03
 * @Wechat:    zhuda1024
 * @Email:     lab1024@163.com
 * @Copyright  1024创新实验室 （ https://1024lab.net ），Since 2012
 */
import { USER_TOKEN } from '@/constants/local-storage-key-const';
import { DATA_TYPE_ENUM } from '@/constants/common-const';
import { decryptData, encryptData } from './encrypt';

const baseUrl = import.meta.env.VITE_APP_API_URL;
const passiveCustomerAuthUrls = ['/xhg/customer-app/homepage', '/xhg/customer-app/profile', '/xhg/customer-app/wechat-openid/bind'];

function getCurrentRoute() {
  const pages = getCurrentPages();
  return pages.length ? pages[pages.length - 1].route : '';
}

function isPassiveCustomerAuthUrl(url) {
  if (passiveCustomerAuthUrls.includes(url)) {
    return true;
  }
  return url === '/xhg/customer-app/env-gold' && getCurrentRoute() === 'pages/customer/mine';
}

function getUserToken() {
  let token = uni.getStorageSync(USER_TOKEN);
  if (token) {
    return token;
  }
  return '';
}

/**
 * 处理返回的消息
 */
function handleResponse(response, resolve, reject, url) {
  // 如果是加密数据
  if (response.data.dataType === DATA_TYPE_ENUM.ENCRYPT.value) {
    response.data.encryptData = response.data.data;
    let decryptStr = decryptData(response.data.data);
    if (decryptStr) {
      response.data.data = JSON.parse(decryptStr);
    }
  }

  const res = response.data;
  if (res.code && res.code !== 1) {
    const loginInvalid = res.code === 30007 || res.code === 30008 || res.code === 30012;
    if (url && isPassiveCustomerAuthUrl(url) && loginInvalid) {
      reject(response);
      return;
    }
    if (url && url.startsWith('/xhg/customer-app/') && loginInvalid) {
      uni.removeStorageSync('customer_token');
      uni.removeStorageSync('customer_info');
      uni.showToast({
        title: res.msg || '请先登录',
        icon: 'none',
      });
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/customer/login' });
      }, 500);
      reject(response);
      return;
    }
    if (url && url.startsWith('/xhg/worker-app/') && loginInvalid) {
      uni.removeStorageSync('worker_token');
      uni.removeStorageSync('worker_info');
      uni.showToast({
        title: res.msg || '请先登录',
        icon: 'none',
      });
      setTimeout(() => {
        uni.navigateTo({ url: '/pages/worker/login' });
      }, 500);
      reject(response);
      return;
    }
    // `token` 过期或者账号已在别处登录
    if (loginInvalid) {
      uni.showToast({
        title: res.msg,
        icon: 'none',
      });
      uni.navigateTo({ url: '/pages/customer/login' });
    }

    uni.showToast({
      title: res.msg,
      icon: 'none',
    });
    reject(response);
  } else {
    resolve(res);
  }
}

/**
 * 通用请求封装
 */
export const request = function (url, method, data) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: baseUrl + url, //拼接请求路径
      data: data,
      method: method,
      header: {
        'Authorization':'Bearer ' + getUserToken(),
      },
      success: (response) => {
        handleResponse(response, resolve, reject, url);
      },
      fail: (error) => {
        reject(error);
      },
    });
  });
};

/**
 * get请求
 */
export const getRequest = (url) => {
  return request(url, 'GET');
};

/**
 * post请求
 */
export const postRequest = (url, data) => {
  return request(url, 'POST', data);
};

// ================================= 加密 =================================

/**
 * 加密请求参数的post请求
 */
export const postEncryptRequest = (url, data) => {
  return request(url, 'POST', { encryptData: encryptData(data) });
};

// ================================= 文件 =================================

export const uploadRequest = function (filePath, folder, options = {}) {
  return new Promise((resolve, reject) => {
    const uploadUrl = options.url || '/support/file/upload';
    uni.uploadFile({
      url: baseUrl + uploadUrl,
      filePath,
      header: {
        'Authorization':'Bearer ' +  (options.token || getUserToken()),
      },
      name: 'file',
      formData: {
        folder,
        ...(options.formData || {}),
      },
      success: (response) => {
        response.data = JSON.parse(response.data.replace('\uFEFF', ''));
        handleResponse(response, resolve, reject, uploadUrl);
      },
      fail: (error) => {
        reject(error);
      },
    });
  });
};
