<script>
  function redirectToLastLoginRole() {
    const workerToken = uni.getStorageSync('worker_token');
    const customerToken = uni.getStorageSync('customer_token');
    if (!workerToken || customerToken) {
      return;
    }
    const pages = getCurrentPages();
    const currentRoute = pages.length ? pages[pages.length - 1].route : '';
    if (currentRoute && currentRoute.startsWith('pages/worker/')) {
      return;
    }
    uni.reLaunch({ url: workerHomeUrl() });
  }

  function workerHomeUrl() {
    try {
      const workerInfo = JSON.parse(uni.getStorageSync('worker_info') || '{}');
      return workerInfo.maintenancePermission ? '/pages/worker/maintenance-home' : '/pages/worker/mine';
    } catch (e) {
      return '/pages/worker/mine';
    }
  }

  export default {
    onLaunch: function () {
      setTimeout(redirectToLastLoginRole, 0);
    },
    onShow: function () {
      console.log('App Show');
    },
    onHide: function () {
      console.log('App Hide');
    },
  };
</script>

<style lang="scss">
  @import "@/theme/customer.scss";
  @import '@/uni_modules/uni-scss/index.scss';
  /* 设置基准字体大小为16px */
  body {
    font-size: 16px;
  }
</style>
