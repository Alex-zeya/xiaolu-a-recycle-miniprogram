<template>
  <view class="eco-page news">
    <eco-nav title="动态资讯" large />
    <view class="feed">
      <view class="mast-line" />
      <swiper
        v-if="slides.length"
        class="news-swiper"
        :current="activeSlide"
        :autoplay="visible && canSwipe"
        :circular="canSwipe"
        :disable-touch="!canSwipe"
        :interval="5000"
        :duration="350"
        @change="activeSlide = $event.detail.current"
      >
        <swiper-item v-for="(item, index) in slides" :key="item.newsId">
          <view class="lead" :class="'tone-' + index" @tap="goDetail(item.newsId)">
            <view class="intro">
              <text class="label">最新动态</text>
              <text class="headline">{{ item.title }}</text>
              <text class="date">{{ item.publishTime }}</text>
            </view>
            <image v-if="item.coverImage" class="cover" :src="item.coverImage" mode="aspectFill" />
            <image v-else-if="index === 0" class="poster" src="/static/images/eco/snow-reuse.jpg" mode="aspectFit" />
            <image v-else class="illustration" :src="item.symbol" mode="aspectFit" />
          </view>
        </swiper-item>
      </swiper>
      <view v-if="canSwipe" class="pagination">
        <view v-for="(item, index) in slides" :key="item.newsId" class="dot" :class="{ active: activeSlide === index }" />
      </view>
      <view v-if="moreNews.length" class="articles">
        <view v-for="n in moreNews" :key="n.newsId" class="article eco-press" @tap="goDetail(n.newsId)">
          <view class="info">
            <text class="title">{{ n.title }}</text>
            <text class="date">{{ n.publishTime }}</text>
          </view>
          <image v-if="n.coverImage" class="thumb" :src="n.coverImage" mode="aspectFill" />
          <view v-else class="thumb fallback" :class="{ sunny: n.newsId % 2 === 0 }">
            <image class="symbol" :src="n.symbol" mode="aspectFit" />
          </view>
        </view>
      </view>
      <view v-if="loading" class="eco-empty">正在加载动态…</view>
      <view v-else-if="failed" class="eco-empty" @tap="loadData()">暂时无法加载动态<text class="eco-retry">重新加载</text></view>
      <view v-else-if="!list.length" class="eco-empty">
        <image class="eco-empty-art" src="/static/images/eco/journal.png" mode="aspectFit" />暂时没有新动态
      </view>
    </view>
  </view>
</template>

<script setup>
  /* global uni */
  import { ref, computed } from 'vue';
  import { onShow, onHide, onReachBottom } from '@dcloudio/uni-app';
  import EcoNav from '@/components/eco-nav/index.vue';
  import { customerApi } from '@/api/business/xhg/customer-api';

  const list = ref([]);
  const slides = computed(() => list.value.slice(0, 5));
  const canSwipe = computed(() => slides.value.length > 1);
  const activeSlide = ref(0);
  const visible = ref(false);
  const moreNews = computed(() => list.value.slice(1));
  const loading = ref(false);
  const failed = ref(false);
  const pageNum = ref(0);
  const hasMore = ref(true);
  // 仅在未配置封面图时使用，标题无对应主题则用通用插画。
  const topics = [
    [/纸箱|废纸|纸板/, 'paper'],
    [/回收机|投递/, 'machine'],
    [/易拉罐|金属/, 'metal'],
    [/玻璃/, 'glass'],
    [/手机回收|旧手机/, 'phone'],
    [/旧鞋|运动鞋/, 'shoe'],
    [/瓶|塑料/, 'bottle'],
    [/旧衣|衣物|纺织/, 'textiles'],
    [/环保金|兑换/, 'coin'],
    [/上门|取件/, 'van'],
    [/站点|回收点|交投点/, 'map'],
  ];
  function topicArt(title, index) {
    const matched = topics.find(([pattern]) => pattern.test(title || ''));
    const icon = matched ? matched[1] : ['journal', 'mail', 'leaf'][index % 3];
    return '/static/images/eco/' + icon + '.png';
  }

  onShow(() => {
    visible.value = true;
    loadData(true);
  });
  onHide(() => {
    visible.value = false;
  });
  onReachBottom(() => {
    if (hasMore.value && !failed.value) loadData();
  });

  async function loadData(reset = false) {
    if (loading.value) return;
    loading.value = true;
    failed.value = false;
    const next = reset ? 1 : pageNum.value + 1;
    try {
      const res = await customerApi.newsList({ pageNum: next, pageSize: 10 });
      const data = (res.data.list || []).map((n, i) => ({
        ...n,
        symbol: topicArt(n.title, i),
      }));
      if (next === 1) {
        const currentId = slides.value[activeSlide.value]?.newsId;
        list.value = data;
        activeSlide.value = Math.max(0, slides.value.findIndex((item) => item.newsId === currentId));
      } else {
        list.value = list.value.concat(data);
      }
      pageNum.value = next;
      hasMore.value = data.length >= 10;
    } catch (e) {
      failed.value = true;
    } finally {
      loading.value = false;
    }
  }

  function goDetail(id) {
    uni.navigateTo({ url: '/pages/customer/news-detail?newsId=' + id });
  }
</script>

<style scoped>
  .news { background: #fbfdff; color: #123955; }
  .feed { padding: 4rpx 34rpx 54rpx; }
  .mast-line { height: 5rpx; background: #143e63; border-bottom: 2rpx solid #143e63; padding-bottom: 6rpx; background-clip: content-box; margin-bottom: 30rpx; }
  .news-swiper { height: 296rpx; }
  .lead { display: flex; align-items: center; height: 100%; overflow: hidden; background: #d9efff; border-radius: 26rpx 60rpx 26rpx 26rpx; }
  .tone-1 { background: #ffedca; }
  .tone-2 { background: #d9f3e9; }
  .tone-3 { background: #e1f2fa; }
  .tone-4 { background: #ffe6d7; }
  .intro { flex: 1; min-width: 0; padding-left: 32rpx; }
  .cover { width: 244rpx; height: 248rpx; margin: 0 24rpx 0 8rpx; border-radius: 18rpx 60rpx 18rpx 18rpx; }
  .poster { flex-shrink: 0; width: 210rpx; height: 280rpx; margin: 0 8rpx 0 36rpx; border-radius: 18rpx 52rpx 18rpx 18rpx; }
  .illustration { width: 252rpx; height: 100%; margin: 0 12rpx; }
  .label { display: inline-block; font-size: 24rpx; letter-spacing: 2rpx; font-weight: 650; padding-bottom: 3rpx; border-bottom: 7rpx solid #ffcf53; margin-bottom: 18rpx; line-height: 1; }
  .headline, .title { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; word-break: break-all; }
  .headline { line-height: 1.4; font-size: 40rpx; font-weight: 800; -webkit-line-clamp: 2; font-family: 'Songti SC', 'STSong', 'Noto Serif CJK SC', serif; }
  .date { display: block; margin-top: 18rpx; font-size: 24rpx; color: #4f6980; }
  .pagination { display: flex; align-items: center; justify-content: center; padding-top: 20rpx; }
  .dot { width: 10rpx; height: 10rpx; border-radius: 6rpx; margin: 0 6rpx; background: #c5d9ea; }
  .dot.active { width: 34rpx; background: var(--eco-accent); }
  .articles { margin-top: 10rpx; }
  .article { display: flex; align-items: center; padding: 30rpx 0; gap: 32rpx; }
  .article + .article { border-top: 1px solid #dfe9f1; }
  .info { flex: 1; min-width: 0; }
  .title { -webkit-line-clamp: 2; font-size: 32rpx; font-weight: 600; }
  .thumb { width: 192rpx; height: 146rpx; border-radius: 18rpx; }
  .fallback { background: #e5f2ff; display: flex; align-items: center; justify-content: center; }
  .sunny { background: #ffebc7; }
  .symbol { width: 136rpx; height: 126rpx; }
</style>
