import { customerApi } from '@/api/business/xhg/customer-api';

// 小程序的产品名与后台配置的运营主体、品牌图标分开。
export const APP_NAME = '小鹿A回收';

const PREVIOUS_NAME = '小鹿回收';

// 品牌名本身不能用来推定公司的注册全称。
export function getOperatorName(config) {
  const name = config?.brandName?.trim();
  return name && name !== APP_NAME && name !== PREVIOUS_NAME ? name : '本服务运营方';
}

const STORAGE_KEY = 'xhg_brand_config';

const DEFAULT_CONFIG = {
  brandName: '',
  brandLogoUrl: '',
  customerHomeTitle: '',
  workerLoginTitle: '',
  appVersion: '',
  customerWithdrawAuditTemplateId: '',
};

function normalizeConfig(config) {
  return {
    brandName: config?.brandName || '',
    brandLogoUrl: config?.brandLogoUrl || '',
    customerHomeTitle: config?.customerHomeTitle || '',
    workerLoginTitle: String(config?.workerLoginTitle || '').split(PREVIOUS_NAME).join(APP_NAME),
    appVersion: config?.appVersion || '',
    customerWithdrawAuditTemplateId: config?.customerWithdrawAuditTemplateId || '',
  };
}

export function getCachedBrandConfig() {
  try {
    return normalizeConfig(JSON.parse(uni.getStorageSync(STORAGE_KEY) || '{}'));
  } catch (e) {
    return { ...DEFAULT_CONFIG };
  }
}

export async function refreshBrandConfig() {
  try {
    const res = await customerApi.brandConfig();
    const config = normalizeConfig(res.data || {});
    uni.setStorageSync(STORAGE_KEY, JSON.stringify(config));
    return config;
  } catch (e) {
    return getCachedBrandConfig();
  }
}
