<template>
  <view class="container">
    <!-- 空白页 -->
    <view v-if="!hasLogin || empty === true" class="empty">
      <image src="/static/emptyCart.jpg" mode="aspectFit"></image>
      <view v-if="hasLogin" class="empty-tips">
        采购清单暂无物料
        <navigator class="navigator" url="../category/category" open-type="switchTab"
          >前往选品目录 ›</navigator
        >
      </view>
      <view v-else class="empty-tips">
        请登录后查看企业采购单
        <view class="navigator" @click="handleNavToLogin">立即登录</view>
      </view>
    </view>
    <view v-else>
      <!-- 顶部采购概览提示 -->
      <view class="cart-banner">
        <text class="banner-title">企业采购清单</text>
        <text class="banner-sub">支持大批量直接输入，同商品混批自动匹配阶梯价</text>
      </view>

      <!-- 列表 -->
      <view class="cart-list">
        <block v-for="(item, index) in cartList" :key="item.id">
          <view class="cart-item" :class="{ 'b-b': index !== cartList.length - 1 }">
            <view class="image-wrapper" @click="handleNavToProductDetail(item.productId)">
              <image
                :src="item.productPic"
                :class="[item.loaded]"
                mode="aspectFill"
                lazy-load
                @load="handleImageLoad(index)"
                @error="handleImageError(index)"
              ></image>
              <view
                class="yticon icon-xuanzhong2 checkbox"
                :class="{ checked: item.checked }"
                @click.stop="handleCheck(index)"
              ></view>
            </view>
            <view class="item-right" @click="handleNavToProductDetail(item.productId)">
              <text class="clamp title">{{ item.productName }}</text>
              <text class="clamp attr">{{ item.spDataStr || '标准规格' }}</text>
              <text class="clamp sku-code" v-if="item.productSkuCode">
                SKU: {{ item.productSkuCode }}
              </text>

              <view class="price-row">
                <text class="price">¥{{ getItemPricing(item).unitPrice }}</text>
                <text
                  class="base-price"
                  v-if="getItemPricing(item).isLadderActive && getItemPricing(item).unitPrice < item.price"
                >
                  ¥{{ item.price }}
                </text>
                <text class="ladder-tag" v-if="getItemPricing(item).isLadderActive">
                  {{ getItemPricing(item).discountLabel || '阶梯价' }}
                </text>
              </view>

              <text class="ladder-hint" v-if="getItemPricing(item).nextTierTip">
                {{ getItemPricing(item).nextTierTip }}
              </text>

              <view class="qty-row" @click.stop>
                <uni-number-box
                  class="step"
                  :min="1"
                  :max="999999"
                  :value="item.quantity"
                  :index="index"
                  @eventChange="handleNumberChange"
                ></uni-number-box>
                <view class="quick-adds">
                  <text class="quick-btn" @click.stop="handleQuickAdd(index, 10)">+10</text>
                  <text class="quick-btn" @click.stop="handleQuickAdd(index, 50)">+50</text>
                  <text class="quick-btn" @click.stop="handleQuickAdd(index, 100)">+100</text>
                </view>
              </view>
            </view>
            <text class="del-btn yticon icon-fork" @click.stop="handleDeleteCartItem(index)"></text>
          </view>
        </block>
      </view>
      <!-- 底部菜单栏 -->
      <view class="action-section">
        <view class="checkbox">
          <image
            :src="allChecked ? '/static/selected.png' : '/static/select.png'"
            mode="aspectFit"
            @click="handleCheckAll"
          ></image>
          <view class="clear-btn" :class="{ show: allChecked }" @click="handleClearCart">清空</view>
        </view>
        <view class="total-box">
          <text class="price">¥{{ totalPrice.toFixed(2) }}</text>
          <text class="total-sub">已选 {{ selectedSkuCount }} 项 · 共 {{ totalQuantity }} 件</text>
        </view>
        <button type="primary" class="no-border confirm-btn" @click="handleCreateOrder">
          去确认订单
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useMemberStore } from '@/stores/member'
import { getCartListAPI, deleteCartAPI, updateCartQuantityAPI, clearCartAPI } from '@/apis/cart'
import { getProductDetailAPI } from '@/apis/product'
import type { CartItem } from '@/types/cart'
import type { PmsProductLadder } from '@/types/product'
import { calcLadderUnitPrice } from '@/utils/procurement'
import uniNumberBox from '@/components/uni-number-box.vue'

// ===== Store 相关 =====
// 获取会员store
const memberStore = useMemberStore()
// 是否登录
const hasLogin = computed(() => !!memberStore.memberInfo)

// ===== 页面数据 =====
// 购物车中商品总价
const totalPrice = ref(0)
// 选中商品总件数
const totalQuantity = ref(0)
// 选中SKU种数
const selectedSkuCount = ref(0)
// 购物车中商品是否全部选中
const allChecked = ref(false)
// 购物车中商品是否为空
const empty = ref(false)
// 购物车中商品列表
const cartList = ref<CartItem[]>([])
// 各商品阶梯价规则缓存
const productLadderMap = ref<Record<number, PmsProductLadder[]>>({})
// ===== 数据加载 =====
// 拉取商品阶梯价规则
const loadProductLadders = async (list: CartItem[]) => {
  const uniqueIds = Array.from(new Set(list.map((i) => i.productId))).filter(
    (id) => !(id in productLadderMap.value),
  )
  if (uniqueIds.length === 0) return

  await Promise.all(
    uniqueIds.map(async (productId) => {
      try {
        const res = await getProductDetailAPI(productId)
        productLadderMap.value[productId] = res.data?.productLadderList || []
      } catch {
        productLadderMap.value[productId] = []
      }
    }),
  )
  calcTotal()
}

// 加载购物车数据
const loadData = async () => {
  if (!hasLogin.value) {
    return
  }
  try {
    const res = await getCartListAPI()
    const list = res.data as CartItem[]
    cartList.value = list.map((item) => {
      item.checked = true
      item.loaded = 'loaded'
      try {
        const spDataArr = JSON.parse(item.productAttr)
        let spDataStr = ''
        for (const attr of spDataArr) {
          spDataStr += attr.key
          spDataStr += ':'
          spDataStr += attr.value
          spDataStr += '; '
        }
        item.spDataStr = spDataStr.trim()
      } catch {
        item.spDataStr = item.productAttr || ''
      }
      return item
    })
    calcTotal()
    loadProductLadders(cartList.value)
  } catch (e) {
    console.error('加载采购清单失败', e)
  }
}

// ===== 生命周期 =====
// 监听购物车列表变化
watch(
  () => cartList.value.length,
  (len) => {
    empty.value = len === 0
  },
)

// 页面显示时调用
onShow(() => {
  loadData()
})

// ===== 事件处理方法 =====
// 图片加载完成
const handleImageLoad = (index: number) => {
  cartList.value[index].loaded = 'loaded'
}

// 图片加载失败
const handleImageError = (index: number) => {
  cartList.value[index].productPic = '/static/errorImage.jpg'
}

// 跳转登录
const handleNavToLogin = () => {
  uni.navigateTo({
    url: '/pages/public/login',
  })
}

// 选择商品
const handleCheck = (index: number) => {
  cartList.value[index].checked = !cartList.value[index].checked
  calcTotal()
}

// 全选商品
const handleCheckAll = () => {
  const checked = !allChecked.value
  cartList.value.forEach((item) => {
    item.checked = checked
  })
  allChecked.value = checked
  calcTotal()
}

// 修改商品数量
const handleNumberChange = async (data: { number: number; index: number }) => {
  const cartItem = cartList.value[data.index]
  try {
    await updateCartQuantityAPI({ id: cartItem.id, quantity: data.number })
    cartItem.quantity = data.number
    calcTotal()
  } catch (e) {
    console.error('更新数量失败', e)
  }
}

// 删除商品
const handleDeleteCartItem = async (index: number) => {
  const row = cartList.value[index]
  try {
    await deleteCartAPI({ ids: row.id })
    cartList.value.splice(index, 1)
    calcTotal()
    uni.hideLoading()
  } catch (e) {
    console.error('删除失败', e)
  }
}

// 跳转到商品详情
const handleNavToProductDetail = (productId: number) => {
  uni.navigateTo({
    url: `/pages/product/product?id=${productId}`,
  })
}

// 清空购物车
const handleClearCart = () => {
  uni.showModal({
    content: '清空购物车？',
    success: async (e) => {
      if (e.confirm) {
        try {
          await clearCartAPI()
          cartList.value = []
        } catch (err) {
          console.error('清空失败', err)
        }
      }
    },
  })
}

// 去结算
const handleCreateOrder = () => {
  const list = cartList.value
  const cartIds: string[] = []
  list.forEach((item) => {
    if (item.checked) {
      cartIds.push(item.id)
    }
  })
  if (cartIds.length === 0) {
    uni.showToast({
      title: '您还未选择要下单的商品！',
      duration: 1000,
    })
    return
  }
  uni.navigateTo({
    url: `/pages/order/createOrder?cartIds=${JSON.stringify(cartIds)}`,
  })
}

// 快捷增量加购
const handleQuickAdd = async (index: number, delta: number) => {
  const cartItem = cartList.value[index]
  if (!cartItem) return
  const nextQty = Math.min(999999, (cartItem.quantity || 1) + delta)
  await handleNumberChange({ index, number: nextQty })
}

// 计算同商品跨SKU累计数量（用于阶梯价联动）
const getProductGroupQuantity = (productId: number) => {
  return cartList.value
    .filter((i) => i.productId === productId && i.checked !== false)
    .reduce((sum, i) => sum + (i.quantity || 0), 0)
}

// 获取单条购物车记录的阶梯价格信息
const getItemPricing = (item: CartItem) => {
  const ladders = productLadderMap.value[item.productId] || []
  const groupQty = getProductGroupQuantity(item.productId) || item.quantity || 1
  return calcLadderUnitPrice(item.price || 0, groupQty, ladders)
}

// ===== 其他方法 =====
// 计算商品总价
const calcTotal = () => {
  const list = cartList.value
  if (list.length === 0) {
    empty.value = true
    totalPrice.value = 0
    totalQuantity.value = 0
    selectedSkuCount.value = 0
    return
  }
  let sum = 0
  let qtySum = 0
  let skuCount = 0
  let checked = true
  list.forEach((item) => {
    const quantity = item.quantity || 0
    if (item.checked === true) {
      const pricing = getItemPricing(item)
      sum += pricing.unitPrice * quantity
      qtySum += quantity
      skuCount += 1
    } else if (checked === true) {
      checked = false
    }
  })
  allChecked.value = checked
  totalQuantity.value = qtySum
  selectedSkuCount.value = skuCount
  totalPrice.value = Number(sum.toFixed(2))
}
</script>

<style lang="scss" scoped>
.container {
  padding-bottom: 134rpx;

  .empty {
    position: fixed;
    left: 0;
    top: 0;
    width: 100%;
    height: 100vh;
    padding-bottom: 100rpx;
    display: flex;
    justify-content: center;
    flex-direction: column;
    align-items: center;
    background: #fff;

    image {
      width: 240rpx;
      height: 160rpx;
      margin-bottom: 30rpx;
    }

    .empty-tips {
      display: flex;
      font-size: 26rpx;
      color: #c0c4cc;

      .navigator {
        color: #165DFF;
        margin-left: 16rpx;
      }
    }
  }
}

.cart-banner {
  display: flex;
  flex-direction: column;
  padding: 20rpx 30rpx;
  background: #F4F7FC;
  border-bottom: 1rpx solid #DCE6F9;

  .banner-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #0F294A;
  }

  .banner-sub {
    margin-top: 4rpx;
    font-size: 22rpx;
    color: #5C6B7E;
  }
}

.cart-item {
  display: flex;
  position: relative;
  padding: 28rpx 30rpx;
  background: #fff;

  .image-wrapper {
    width: 200rpx;
    height: 200rpx;
    flex-shrink: 0;
    position: relative;

    image {
      width: 100%;
      height: 100%;
      border-radius: 10rpx;
    }
  }

  .checkbox {
    position: absolute;
    left: -16rpx;
    top: -16rpx;
    z-index: 8;
    font-size: 44rpx;
    line-height: 1;
    padding: 4rpx;
    color: #c0c4cc;
    background: #fff;
    border-radius: 50px;
  }

  .item-right {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
    position: relative;
    padding-left: 24rpx;

    .title {
      font-size: 28rpx;
      font-weight: 500;
      color: #1F2937;
      height: 40rpx;
      line-height: 40rpx;
    }

    .attr {
      font-size: 24rpx;
      color: #6B7280;
      height: 38rpx;
      line-height: 38rpx;
    }

    .sku-code {
      font-size: 22rpx;
      color: #86909C;
      line-height: 32rpx;
    }

    .price-row {
      display: flex;
      align-items: baseline;
      gap: 10rpx;
      margin-top: 6rpx;

      .price {
        font-size: 32rpx;
        font-weight: 700;
        color: #165DFF;
        font-variant-numeric: tabular-nums;
      }

      .base-price {
        font-size: 22rpx;
        color: #9CA3AF;
        text-decoration: line-through;
      }

      .ladder-tag {
        padding: 2rpx 10rpx;
        font-size: 20rpx;
        color: #165DFF;
        background: #E8F2FF;
        border-radius: 6rpx;
      }
    }

    .ladder-hint {
      font-size: 20rpx;
      color: #D97706;
      margin-top: 4rpx;
    }

    .qty-row {
      margin-top: 12rpx;
      display: flex;
      flex-direction: column;
      gap: 10rpx;
    }

    .quick-adds {
      display: flex;
      gap: 10rpx;

      .quick-btn {
        padding: 4rpx 14rpx;
        font-size: 20rpx;
        color: #165DFF;
        background: #E8F2FF;
        border-radius: 6rpx;
      }
    }
  }

  .del-btn {
    padding: 4rpx 10rpx;
    font-size: 34rpx;
    height: 50rpx;
    color: #909399;
  }
}

.action-section {
  /* #ifdef H5 */
  margin-bottom: 100rpx;
  /* #endif */
  position: fixed;
  left: 30rpx;
  bottom: calc(30rpx + env(safe-area-inset-bottom));
  z-index: 95;
  display: flex;
  align-items: center;
  width: 690rpx;
  height: 100rpx;
  padding: 0 30rpx;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 20rpx 0 rgba(0, 0, 0, 0.5);
  border-radius: 16rpx;

  .checkbox {
    height: 52rpx;
    position: relative;

    image {
      width: 52rpx;
      height: 100%;
      position: relative;
      z-index: 5;
    }
  }

  .clear-btn {
    position: absolute;
    left: 26rpx;
    top: 0;
    z-index: 4;
    width: 0;
    height: 52rpx;
    line-height: 52rpx;
    padding-left: 38rpx;
    font-size: 28rpx;
    color: #fff;
    background: #c0c4cc;
    border-radius: 0 50px 50px 0;
    opacity: 0;
    transition: 0.2s;

    &.show {
      opacity: 1;
      width: 120rpx;
    }
  }

  .total-box {
    flex: 1;
    display: flex;
    flex-direction: column;
    text-align: right;
    padding-right: 28rpx;

    .price {
      font-size: 32rpx;
      font-weight: 700;
      color: #165DFF;
      font-variant-numeric: tabular-nums;
    }

    .total-sub {
      font-size: 20rpx;
      color: #86909C;
      margin-top: 2rpx;
    }
  }

  .confirm-btn {
    padding: 0 36rpx;
    margin: 0;
    border-radius: 100px;
    height: 76rpx;
    line-height: 76rpx;
    font-size: 28rpx;
    background: #165DFF;
    box-shadow: 0 6rpx 16rpx rgba(22, 93, 255, 0.35);
  }
}

.action-section .checkbox.checked,
.cart-item .checkbox.checked {
  color: #165DFF;
}
</style>
