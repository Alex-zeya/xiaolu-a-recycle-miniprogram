/* global uni */
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';

// 设备和交投点的数字 ID 可能相同。仅保存类型和 ID，不缓存地址、坐标或设备状态。
const STORAGE_KEY = 'customer_favorite_sites';

function siteKey(point) {
  const id = point?.deviceId ?? point?.siteId;
  return id == null || id === '' ? '' : (point.siteType || 'DEVICE') + ':' + id;
}

function readSites() {
  try {
    const saved = uni.getStorageSync(STORAGE_KEY);
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useFavoriteSites() {
  const favorites = ref([]);
  onShow(() => {
    favorites.value = readSites();
  });

  function isFavorite(point) {
    return favorites.value.includes(siteKey(point));
  }

  function toggleFavorite(point) {
    const key = siteKey(point);
    if (!key) return;
    const selected = isFavorite(point);
    const next = selected ? favorites.value.filter((id) => id !== key) : [...favorites.value, key];
    try {
      uni.setStorageSync(STORAGE_KEY, next);
      favorites.value = next;
      uni.showToast({ icon: 'none', title: selected ? '已从常用移除' : '已添加到本机常用' });
    } catch {
      uni.showToast({ icon: 'none', title: '未能保存，请重试' });
    }
  }

  return { isFavorite, toggleFavorite };
}
