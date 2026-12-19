import { createSSRApp } from 'vue';
import App from './App.vue';
import { store } from './store/index';
import { getShareTitle, pickShareImageUrl, isShareHomePage, SHARE_PAGE_PATH } from './lib/share-config';

/*每个页面公共css */
import './theme/index.scss';

// 枚举管理
import smartEnumPlugin from '@/plugins/smart-enums-plugin';
import constantsInfo from '@/constants/index';
import lodash from 'lodash';

export function createApp() {
  const app = createSSRApp(App);
  app.use(store);
  app.use(smartEnumPlugin, constantsInfo);
  app.config.globalProperties.$lodash = lodash;
  app.mixin({
    onShareAppMessage: async () => {
      const share = {
        title: await getShareTitle(),
        path: SHARE_PAGE_PATH,
      };
      const imageUrl = await pickShareImageUrl();
      if (imageUrl) {
        share.imageUrl = imageUrl;
      }
      return share;
    },
    onShareTimeline: async () => {
      if (!isShareHomePage()) {
        return false;
      }
      const share = {
        title: await getShareTitle(),
      };
      const imageUrl = await pickShareImageUrl();
      if (imageUrl) {
        share.imageUrl = imageUrl;
      }
      return share;
    },
  });
  return {
    app,
    store,
  };
}
