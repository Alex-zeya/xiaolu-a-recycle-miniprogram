import { customerApi } from '@/api/business/xhg/customer-api';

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
    workerLoginTitle: config?.workerLoginTitle || '',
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
