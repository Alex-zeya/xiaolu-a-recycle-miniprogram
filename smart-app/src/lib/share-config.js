import { customerApi } from '@/api/business/xhg/customer-api';
import { getCachedBrandConfig, refreshBrandConfig } from './brand-config';

const BANNER_STORAGE_KEY = 'xhg_share_banner_images';
const FALLBACK_TITLE = '回收服务';

export const SHARE_PAGE_PATH = 'pages/customer/home';

function normalizeImageList(list) {
  if (!Array.isArray(list)) {
    return [];
  }
  return list
    .map(item => (item && typeof item === 'object' ? item.imageUrl : item))
    .filter(url => url && String(url).trim());
}

function getCachedBannerImages() {
  try {
    return normalizeImageList(JSON.parse(uni.getStorageSync(BANNER_STORAGE_KEY) || '[]'));
  } catch (e) {
    return [];
  }
}

async function fetchBannerImages() {
  const res = await customerApi.banners();
  const list = normalizeImageList(res.data || []);
  if (list.length) {
    uni.setStorageSync(BANNER_STORAGE_KEY, JSON.stringify(list));
  }
  return list;
}

export async function pickShareImageUrl() {
  let list = getCachedBannerImages();
  if (!list.length) {
    try {
      list = await fetchBannerImages();
    } catch (e) {
      list = [];
    }
  }
  if (!list.length) {
    return '';
  }
  return list[Math.floor(Math.random() * list.length)];
}

export async function getShareTitle() {
  let config = getCachedBrandConfig();
  if (!config.brandName) {
    config = await refreshBrandConfig();
  }
  return config.brandName || config.customerHomeTitle || FALLBACK_TITLE;
}

export function isShareHomePage() {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1];
  return !!(current && (current.route || current.__route__) === SHARE_PAGE_PATH);
}
