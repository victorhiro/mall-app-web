<template>
  <view class="container">
    <view class="user-section">
      <!-- 右上角：只保留消息通知，移除重复的设置入口 -->
      <!-- #ifdef MP -->
      <view class="mp-nav-btns">
        <text class="yticon icon-naozhong nav-btn" @click="handleNavToNotice"></text>
      </view>
      <!-- #endif -->

      <view class="user-info-box">
        <view class="portrait-box">
          <image class="portrait" :src="memberInfo?.icon || '/static/missing-face.png'"></image>
        </view>
        <view class="info-box">
          <text class="username">{{ memberInfo?.nickname || memberInfo?.username || '未登录采购员' }}</text>
          <text class="user-sub" v-if="memberInfo">企业采购工作台 · 批量直采</text>
          <text class="user-sub" v-else>登录后发起企业采购与开票</text>
        </view>
      </view>

      <!-- 企业直采通道：语义修正，按钮改为「开通权益」，不绑整卡跳转 -->
      <view class="vip-card-box">
        <view class="b-btn" @click="handleOpenVip">立即开通</view>
        <view class="tit">
          <text class="yticon icon-iLinkapp-"></text>
          企业直采通道
        </view>
        <text class="e-m">B2B 批量采购工作台</text>
        <text class="e-b">支持多规格批量下单、阶梯批价、专票及对公银行转账。</text>
      </view>
    </view>

    <view
      class="cover-container"
      :style="[{ transform: coverTransform, transition: coverTransition }]"
      @touchstart="handleCoverTouchstart"
      @touchmove="handleCoverTouchmove"
      @touchend="handleCoverTouchend"
    >
      <image class="arc" src="/static/arc.png"></image>

      <!-- 数字看板：改为待结算 / 待验收 / 已收藏 真实数据 -->
      <view class="tj-sction">
        <view class="tj-item" @click="handleNavTo('/pages/order/order?state=1')">
          <text class="num">{{ pendingPayCount ?? '-' }}</text>
          <text>待结算</text>
        </view>
        <view class="tj-item" @click="handleNavTo('/pages/order/order?state=2')">
          <text class="num">{{ pendingReceiveCount ?? '-' }}</text>
          <text>待验收</text>
        </view>
        <view class="tj-item" @click="handleNavTo('/pages/user/productCollection')">
          <text class="num">{{ couponCount ?? '-' }}</text>
          <text>已收藏</text>
        </view>
      </view>

      <!-- 采购订单状态导航 -->
      <view class="order-section">
        <view
          class="order-item"
          @click="handleNavTo('/pages/order/order?state=0')"
          hover-class="common-hover"
          :hover-stay-time="50"
        >
          <text class="yticon icon-shouye"></text>
          <text>全部采购</text>
        </view>
        <view
          class="order-item"
          @click="handleNavTo('/pages/order/order?state=1')"
          hover-class="common-hover"
          :hover-stay-time="50"
        >
          <text class="yticon icon-daifukuan"></text>
          <text>待结算</text>
        </view>
        <view
          class="order-item"
          @click="handleNavTo('/pages/order/order?state=2')"
          hover-class="common-hover"
          :hover-stay-time="50"
        >
          <text class="yticon icon-yishouhuo"></text>
          <text>待验收</text>
        </view>
        <view
          class="order-item"
          @click="handleNavTo('/pages/order/order?state=3')"
          hover-class="common-hover"
          :hover-stay-time="50"
        >
          <text class="yticon icon-shouhoutuikuan"></text>
          <text>已完成</text>
        </view>
      </view>

      <!-- 常用采购工具菜单 -->
      <view class="history-section icon">
        <mix-list-cell
          icon="icon-dizhi"
          iconColor="#165DFF"
          title="收货仓库/地址管理"
          @eventClick="handleNavTo('/pages/address/address')"
        ></mix-list-cell>
        <mix-list-cell
          icon="icon-lishijilu"
          iconColor="#3B82F6"
          title="浏览足迹"
          @eventClick="handleNavTo('/pages/user/readHistory')"
        ></mix-list-cell>
        <mix-list-cell
          icon="icon-shoucang"
          iconColor="#10B981"
          title="关注供应商"
          @eventClick="handleNavTo('/pages/user/brandAttention')"
        ></mix-list-cell>
        <mix-list-cell
          icon="icon-shoucang_xuanzhongzhuangtai"
          iconColor="#0EA5E9"
          title="常采商品收藏"
          @eventClick="handleNavTo('/pages/user/productCollection')"
        ></mix-list-cell>
        <!-- 系统设置：右上角已无重复入口，此处保留唯一入口 -->
        <mix-list-cell
          icon="icon-shezhi1"
          iconColor="#64748B"
          title="系统设置"
          border=""
          @eventClick="handleNavTo('/pages/set/set')"
        ></mix-list-cell>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow, onNavigationBarButtonTap } from '@dcloudio/uni-app'
import { useMemberStore } from '@/stores/member'
import { getOrderListAPI } from '@/apis/order'
import { fetchProductCollectionListAPI } from '@/apis/memberProductCollection'
import mixListCell from '@/components/mix-list-cell.vue'

// ===== Store 相关 =====
// 获取会员store
const memberStore = useMemberStore()
// 是否登录
const hasLogin = computed(() => !!memberStore.memberInfo)
// 会员信息
const memberInfo = computed(() => memberStore.memberInfo)

// ===== 页面数据 =====
// 数字看板数据
const pendingPayCount = ref<number | null>(null)     // 待结算
const pendingReceiveCount = ref<number | null>(null)  // 待验收
const couponCount = ref<number | null>(null)          // 已收藏
// 遗罩层变换样式
const coverTransform = ref('translateY(0px)')
// 遮罩层过渡动画
const coverTransition = ref('0s')
// 是否正在拖动
const moving = ref(false)
// 触摸起始Y坐标
let startY = 0
// 触摸移动Y坐标
let moveY = 0
// 页面是否在顶部
const pageAtTop = true

// 跳转采购清单Tab
const handleSwitchToCart = () => {
  uni.switchTab({
    url: '/pages/cart/cart',
  })
}

// 开通企业直采会员
const handleOpenVip = () => {
  uni.showToast({
    title: '企业会员开通功能即将上线',
    icon: 'none',
    duration: 2000,
  })
}

// 加载看板数据
const loadBadgeData = async () => {
  if (!hasLogin.value) return
  try {
    const [payRes, receiveRes, collectRes] = await Promise.allSettled([
      getOrderListAPI({ status: 1, pageNum: 1, pageSize: 1 }),
      getOrderListAPI({ status: 2, pageNum: 1, pageSize: 1 }),
      fetchProductCollectionListAPI({ pageNum: 1, pageSize: 1 }),
    ])
    if (payRes.status === 'fulfilled') {
      pendingPayCount.value = payRes.value?.data?.total ?? 0
    }
    if (receiveRes.status === 'fulfilled') {
      pendingReceiveCount.value = receiveRes.value?.data?.total ?? 0
    }
    if (collectRes.status === 'fulfilled') {
      couponCount.value = (collectRes.value?.data as any)?.total ?? 0
    }
  } catch {
    // 静默失败，显示 '-'
  }
}

onShow(() => {
  loadBadgeData()
})

// 导航栏按钮点击事件
onNavigationBarButtonTap((e: { index: number }) => {
  const index = e.index
  if (index === 0) {
    handleNavTo('/pages/set/set')
  } else if (index === 1) {
    // #ifdef APP-PLUS
    const pages = getCurrentPages()
    const page = pages[pages.length - 1]
    // @ts-ignore
    const currentWebview = page.$getAppWebview()
    currentWebview.hideTitleNViewButtonRedDot({
      index,
    })
    // #endif
    uni.navigateTo({
      url: '/pages/notice/notice',
    })
  }
})

// ===== 事件处理方法 =====
// 页面导航（未登录时跳转登录页）
const handleNavTo = (url: string) => {
  if (!hasLogin.value) {
    url = '/pages/public/login'
  }
  uni.navigateTo({
    url,
  })
}

// 跳转到通知页（小程序端导航栏右侧按钮）
const handleNavToNotice = () => {
  uni.navigateTo({
    url: '/pages/notice/notice',
  })
}

// 遮罩层触摸开始
const handleCoverTouchstart = (e: TouchEvent) => {
  if (!pageAtTop) {
    return
  }
  coverTransition.value = 'transform .1s linear'
  startY = e.touches[0].clientY
}

// 遮罩层触摸移动
const handleCoverTouchmove = (e: TouchEvent) => {
  moveY = e.touches[0].clientY
  let moveDistance = moveY - startY
  if (moveDistance < 0) {
    moving.value = false
    return
  }
  moving.value = true
  if (moveDistance >= 80 && moveDistance < 100) {
    moveDistance = 80
  }

  if (moveDistance > 0 && moveDistance <= 80) {
    coverTransform.value = `translateY(${moveDistance}px)`
  }
}

// 遮罩层触摸结束
const handleCoverTouchend = () => {
  if (moving.value === false) {
    return
  }
  moving.value = false
  coverTransition.value = 'transform 0.3s cubic-bezier(.21,1.93,.53,.64)'
  coverTransform.value = 'translateY(0px)'
}
</script>

<style lang="scss" scoped>
%flex-center {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

%section {
  display: flex;
  justify-content: space-around;
  align-content: center;
  background: #fff;
  border-radius: 10rpx;
}

.user-section {
  /* 缩短顶部高度，头像区块往上移 */
  height: 420rpx;
  padding: 60rpx 30rpx 0;
  position: relative;
  background: linear-gradient(160deg, #165DFF 0%, #0F3B8F 60%, #0B1F3A 100%);

  .mp-nav-btns {
    position: absolute;
    top: 50rpx;
    right: 30rpx;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 20rpx;

    /* 消息图标：换用醒麟/金钉图标，加圆圈背景增强可视性 */
    .nav-btn {
      width: 64rpx;
      height: 64rpx;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36rpx;
      color: rgba(255, 255, 255, 0.95);
    }
  }
}

.user-info-box {
  height: 150rpx;
  display: flex;
  align-items: center;
  position: relative;
  z-index: 1;

  .portrait {
    width: 110rpx;
    height: 110rpx;
    border: 4rpx solid rgba(255,255,255,0.8);
    border-radius: 50%;
    box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.2);
  }

  .username {
    font-size: 36rpx;
    font-weight: 600;
    color: #fff;
    margin-left: 24rpx;
  }

  .user-sub {
    font-size: 24rpx;
    color: rgba(255,255,255,0.7);
    margin-left: 24rpx;
    margin-top: 6rpx;
    display: block;
  }
}

.vip-card-box {
  display: flex;
  flex-direction: column;
  color: #e0ecff;
  /* 稍减卡片高度，配合头部缩短 */
  height: 196rpx;
  background: linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%);
  border: 1rpx solid rgba(255,255,255,0.22);
  border-radius: 24rpx;
  overflow: hidden;
  position: relative;
  padding: 20rpx 28rpx;
  backdrop-filter: blur(10px);

  /* 开通按钮：语义为开通企业直采会员权益 */
  .b-btn {
    position: absolute;
    right: 24rpx;
    top: 20rpx;
    width: 140rpx;
    height: 44rpx;
    text-align: center;
    line-height: 44rpx;
    font-size: 24rpx;
    color: #0F294A;
    border-radius: 999rpx;
    background: linear-gradient(to right, #E8F2FF, #FFFFFF);
    z-index: 1;
    font-weight: 600;
  }

  .tit {
    font-size: 30rpx;
    color: #FFFFFF;
    margin-bottom: 20rpx;
    font-weight: 600;

    .yticon {
      color: #93C5FD;
      margin-right: 16rpx;
    }
  }

  .e-m {
    font-size: 24rpx;
    color: rgba(255,255,255,0.9);
    font-weight: 500;
  }

  .e-b {
    font-size: 22rpx;
    color: rgba(255,255,255,0.6);
    margin-top: 10rpx;
  }
}

.cover-container {
  background: $page-color-base;
  /* cover 跟随头部缩短一起应调 */
  margin-top: -120rpx;
  padding: 0 24rpx;
  position: relative;
  padding-bottom: 20rpx;

  .arc {
    position: absolute;
    left: 0;
    top: -34rpx;
    width: 100%;
    height: 36rpx;
  }
}

.tj-sction {
  @extend %section;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);

  .tj-item {
    @extend %flex-center;
    flex-direction: column;
    height: 140rpx;
    font-size: 24rpx;
    color: #75787d;
  }

  .num {
    font-size: 36rpx;
    font-weight: 700;
    color: $font-color-dark;
    margin-bottom: 8rpx;
  }
}

.order-section {
  @extend %section;
  padding: 28rpx 0;
  margin-top: 20rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);

  .order-item {
    @extend %flex-center;
    width: 120rpx;
    height: 120rpx;
    border-radius: 10rpx;
    font-size: 24rpx;
    color: $font-color-dark;
  }

  .yticon {
    font-size: 48rpx;
    margin-bottom: 18rpx;
    color: $base-color;
  }

  .icon-shouhoutuikuan {
    font-size: 44rpx;
  }
}

.history-section {
  padding: 30rpx 0 0;
  margin-top: 20rpx;
  background: #fff;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);
  overflow: hidden;
}
</style>
