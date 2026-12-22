<template>
  <view class="container">
    <!-- 自定义导航栏 -->
    <view class="custom-navbar" :style="{ background: navBgColor }">
      <view class="status-bar" :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="navbar-content">
        <view class="nav-back" @click="handleGoBack">
          <view class="back-arrow" :style="{ borderColor: navIconColor }"></view>
        </view>
        <text class="nav-title" :style="{ opacity: navTitleOpacity }">详情展示</text>
      </view>
    </view>

    <!-- 占位区域，防止内容被导航栏遮挡 -->
    <!-- 轮播图本身需要顶到最上面，导航栏覆盖其上 -->
    <!-- 不需要占位，因为轮播图需要从顶部开始显示 -->

    <!-- 轮播图 -->
    <view class="carousel">
      <swiper indicator-dots circular :duration="400">
        <swiper-item class="swiper-item" v-for="(item, index) in imgList" :key="index">
          <view class="image-wrapper">
            <image :src="item" class="loaded" mode="aspectFill"></image>
          </view>
        </swiper-item>
      </swiper>
    </view>

    <!-- 商品基本信息 -->
    <view class="introduce-section">
      <text class="title">{{ product.name }}</text>
      <text class="title2">{{ product.subTitle }}</text>
      <view class="price-box">
        <text class="price-tip">¥</text>
        <text class="price">{{ displayUnitPrice }}</text>
        <text class="m-price" v-if="product.originalPrice && product.originalPrice > displayUnitPrice">
          ¥{{ product.originalPrice }}
        </text>
        <text class="ladder-badge" v-if="ladderPricing.isLadderActive">
          {{ ladderPricing.discountLabel || '阶梯批价' }}
        </text>
      </view>

      <!-- 阶梯采购价明细卡片 -->
      <view class="ladder-panel" v-if="sortedLadderList.length > 0">
        <view class="ladder-header">
          <text class="ladder-title">阶梯采购价</text>
          <text class="ladder-tip" v-if="ladderPricing.nextTierTip">{{ ladderPricing.nextTierTip }}</text>
          <text class="ladder-tip active" v-else-if="ladderPricing.isLadderActive">已享最高阶梯优惠</text>
        </view>
        <view class="ladder-tiers">
          <view
            v-for="tier in sortedLadderList"
            :key="tier.id"
            class="ladder-tier-item"
            :class="{ active: ladderPricing.activeTier?.id === tier.id }"
          >
            <text class="tier-qty">≥ {{ tier.count }} 件</text>
            <text class="tier-price">¥{{ calcTierPrice(tier) }}</text>
            <text class="tier-fold" v-if="tier.discount > 0 && tier.discount < 1">
              {{ (tier.discount * 10).toFixed(1) }}折
            </text>
          </view>
        </view>
      </view>

      <view class="bot-row">
        <text>货号: {{ product.productSn || '-' }}</text>
        <text>销量: {{ product.sale || 0 }}</text>
        <text>库存: {{ product.stock || 0 }}</text>
      </view>
    </view>

    <!-- 商品规格、参数、服务等 -->
    <view class="c-list">
      <view class="c-row b-b" @click="handleOpenBatchModal('cart')">
        <text class="tit">采购规格</text>
        <view class="con">
          <text v-if="totalBatchQuantity > 0" class="selected-text primary">
            已选 {{ selectedSkuCount }} 种规格，共 {{ totalBatchQuantity }} 件
          </text>
          <template v-else>
            <text class="selected-text" v-for="(sItem, sIndex) in specSelected" :key="sIndex">
              {{ sItem.name }}
            </text>
          </template>
        </view>
        <text class="yticon icon-you"></text>
      </view>
      <view class="c-row b-b" @click="handleToggleAttr">
        <text class="tit">规格参数</text>
        <view class="con">
          <text class="con t-r">查看技术参数</text>
        </view>
        <text class="yticon icon-you"></text>
      </view>
      <view class="c-row b-b" v-if="promotionTipList.length > 0">
        <text class="tit">采买政策</text>
        <view class="con-list">
          <text v-for="item in promotionTipList" :key="item">{{ item }}</text>
        </view>
      </view>
      <view class="c-row b-b">
        <text class="tit">履约服务</text>
        <view class="bz-list con">
          <text v-for="item in serviceList" :key="item">{{ item }} ·</text>
          <text v-if="serviceList.length === 0">支持增值税专票 · 企业对公结算</text>
        </view>
      </view>
    </view>

    <!-- 品牌信息 -->
    <view class="brand-info">
      <view class="d-header">
        <text>供应商 / 品牌信息</text>
      </view>
      <view class="brand-box" @click="handleNavToBrandDetail">
        <view class="image-wrapper">
          <image :src="brand.logo" class="loaded" mode="aspectFit"></image>
        </view>
        <view class="title">
          <text>{{ brand.name }}</text>
          <text>品牌首字母：{{ brand.firstLetter }}</text>
        </view>
      </view>
    </view>

    <!-- 图文详情 -->
    <view class="detail-desc">
      <view class="d-header">
        <text>商品详情与规格说明</text>
      </view>
      <rich-text :nodes="desc"></rich-text>
    </view>

    <!-- 底部操作菜单 -->
    <view class="page-bottom">
      <navigator url="/pages/index/index" open-type="switchTab" class="p-b-btn">
        <text class="yticon icon-xiatubiao--copy"></text>
        <text>工作台</text>
      </navigator>
      <navigator url="/pages/cart/cart" open-type="switchTab" class="p-b-btn">
        <text class="yticon icon-gouwuche"></text>
        <text>采购单</text>
      </navigator>
      <view class="p-b-btn" :class="{ active: favorite }" @click="handleToggleFavorite">
        <text class="yticon icon-shoucang"></text>
        <text>收藏</text>
      </view>

      <view class="action-btn-group">
        <button
          type="primary"
          class="action-btn no-border buy-now-btn"
          @click="handleOpenBatchModal('buy')"
        >
          立即采购
        </button>
        <button
          type="primary"
          class="action-btn no-border add-cart-btn"
          @click="handleOpenBatchModal('cart')"
        >
          批量加购
        </button>
      </view>
    </view>

    <!-- 多SKU批量采购-模态层弹窗 -->
    <view class="popup spec" :class="specClass" @touchmove.stop.prevent @click="handleToggleSpec">
      <view class="mask"></view>
      <view class="layer attr-content batch-layer" @click.stop>
        <view class="a-t">
          <image :src="product.pic" mode="aspectFill"></image>
          <view class="right">
            <text class="batch-title clamp">{{ product.name }}</text>
            <text class="price">
              当前单价：¥{{ displayUnitPrice }}
              <text class="ladder-badge" v-if="ladderPricing.isLadderActive">
                {{ ladderPricing.discountLabel || '阶梯价' }}
              </text>
            </text>
            <text class="stock">总库存：{{ product.stock }} 件 · 支持多规格混合加购</text>
          </view>
        </view>

        <!-- 阶梯提示条 -->
        <view class="modal-ladder-bar" v-if="sortedLadderList.length > 0">
          <text class="bar-label">阶梯优惠：</text>
          <text class="bar-info" v-if="ladderPricing.nextTierTip">{{ ladderPricing.nextTierTip }}</text>
          <text class="bar-info hit" v-else-if="ladderPricing.isLadderActive">
            当前共 {{ totalBatchQuantity }} 件，已享最高阶梯批价
          </text>
          <text class="bar-info" v-else>混合采购数量累计计算阶梯价</text>
        </view>

        <!-- 多SKU数量矩阵列表 -->
        <scroll-view scroll-y class="batch-sku-scroll">
          <view class="batch-sku-item" v-for="sku in skuStockList" :key="sku.id">
            <view class="sku-info">
              <text class="sku-name">{{ formatSkuSpec(sku.spData) }}</text>
              <view class="sku-meta">
                <text class="sku-code" v-if="sku.skuCode">编码: {{ sku.skuCode }}</text>
                <text class="sku-stock">库存: {{ sku.stock }}</text>
              </view>
              <text class="sku-price">¥{{ getSkuEffectivePrice(sku) }}/件</text>
            </view>

            <view class="sku-qty-ctrl">
              <view class="qty-stepper">
                <view class="step-btn" @click="adjustSkuQty(sku, -1)">-</view>
                <input
                  class="step-input"
                  type="number"
                  :value="skuQtyMap[sku.id] ?? 0"
                  @input="onSkuQtyInput(sku, $event)"
                  @blur="onSkuQtyBlur(sku, $event)"
                />
                <view class="step-btn" @click="adjustSkuQty(sku, 1)">+</view>
              </view>
              <view class="quick-adds">
                <text class="quick-tag" @click="adjustSkuQty(sku, 10)">+10</text>
                <text class="quick-tag" @click="adjustSkuQty(sku, 50)">+50</text>
                <text class="quick-tag" @click="adjustSkuQty(sku, 100)">+100</text>
              </view>
            </view>
          </view>
        </scroll-view>

        <!-- 底部汇总与操作 -->
        <view class="batch-footer">
          <view class="batch-summary">
            <text class="summary-count">
              已选 {{ selectedSkuCount }} 种规格，共 {{ totalBatchQuantity }} 件
            </text>
            <text class="summary-amount">预估总额：¥{{ totalBatchAmount.toFixed(2) }}</text>
          </view>
          <view class="batch-btns">
            <button
              class="batch-btn secondary"
              :disabled="batchSubmitting"
              @click="handleBatchSubmit(false)"
            >
              加入采购单
            </button>
            <button
              class="batch-btn primary"
              :disabled="batchSubmitting"
              @click="handleBatchSubmit(true)"
            >
              立即采购
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 属性-模态层弹窗 -->
    <view class="popup spec" :class="attrClass" @touchmove.stop.prevent @click="handleToggleAttr">
      <view class="mask"></view>
      <view class="layer attr-content no-padding" @click.stop>
        <view class="c-list">
          <view v-for="item in attrList" class="c-row b-b" :key="item.key">
            <text class="tit">{{ item.key }}</text>
            <view class="con">
              <text class="con t-r">{{ item.value }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad, onPageScroll } from '@dcloudio/uni-app'
import { getProductDetailAPI } from '@/apis/product'
import { addCartAPI } from '@/apis/cart'
import { createReadHistoryAPI } from '@/apis/memberReadHistory'
import {
  createProductCollectionAPI,
  deleteProductCollectionAPI,
  getProductCollectionDetailAPI,
} from '@/apis/memberProductCollection'
import { useMemberStore } from '@/stores/member'
import type {
  PmsProduct,
  PmsProductAttribute,
  PmsProductAttributeValue,
  PmsSkuStock,
  PmsProductLadder,
  SpecOption,
  ServiceItem,
} from '@/types/product'
import type { PmsBrand } from '@/types/brand'
import { calcLadderUnitPrice, formatProductAttrText } from '@/utils/procurement'

// ===== 导航栏相关 =====
const statusBarHeight = ref(0)
const scrollY = ref(0)

// 导航栏背景色：初始透明，滚动超过一定距离后渐变为白色
const navBgColor = computed(() => {
  const opacity = Math.min(scrollY.value / 200, 1)
  return `rgba(255, 255, 255, ${opacity})`
})

// 导航栏标题透明度：滚动超过一定距离后显示
const navTitleOpacity = computed(() => {
  return Math.min(scrollY.value / 200, 1)
})

// 导航栏图标颜色：初始白色（在轮播图上），滚动后变深色
const navIconColor = computed(() => {
  const progress = Math.min(scrollY.value / 200, 1)
  return progress > 0.5 ? '#333' : '#fff'
})

// ===== 常量 =====

// 默认服务列表
const defaultServiceList: ServiceItem[] = [
  { id: 1, name: '企业专票' },
  { id: 2, name: '破损包赔' },
  { id: 3, name: '大宗物流' },
]

// ===== 状态变量 =====

// 弹窗状态
const specClass = ref<'none' | 'show' | 'hide'>('none')
const attrClass = ref<'none' | 'show' | 'hide'>('none')
const batchSubmitting = ref(false)

// 商品数据
const product = ref<PmsProduct>({} as PmsProduct)
const brand = ref<PmsBrand>({} as PmsBrand)
const imgList = ref<string[]>([])
const desc = ref('')

// 规格与阶梯价格相关
const specList = ref<PmsProductAttribute[]>([])
const specChildList = ref<SpecOption[]>([])
const specSelected = ref<SpecOption[]>([])
const skuStockList = ref<PmsSkuStock[]>([])
const productLadderList = ref<PmsProductLadder[]>([])
const skuQtyMap = ref<Record<number, number>>({})

// 属性、促销、服务
const attrList = ref<{ key: string; value: string }[]>([])
const promotionTipList = ref<string[]>([])
const serviceList = ref<string[]>([])

// 收藏状态
const favorite = ref(false)

// 会员状态
const memberStore = useMemberStore()

// 排序后的阶梯价列表
const sortedLadderList = computed(() =>
  [...productLadderList.value].filter((t) => t.count > 0).sort((a, b) => a.count - b.count),
)

// 已选规格种类数
const selectedSkuCount = computed(() =>
  skuStockList.value.filter((sku) => (skuQtyMap.value[sku.id] || 0) > 0).length,
)

// 已选采购总件数
const totalBatchQuantity = computed(() =>
  skuStockList.value.reduce((sum, sku) => sum + (skuQtyMap.value[sku.id] || 0), 0),
)

// 当前阶梯定价结果
const ladderPricing = computed(() =>
  calcLadderUnitPrice(
    Number(product.value.price) || 0,
    totalBatchQuantity.value || 1,
    sortedLadderList.value,
  ),
)

// 展示单价
const displayUnitPrice = computed(() => ladderPricing.value.unitPrice)

// 获取单个SKU在当前总数量下的有效单价
const getSkuBasePrice = (sku: PmsSkuStock) => {
  if (product.value.promotionType === 1) {
    return sku.promotionPrice ?? sku.price
  }
  return sku.price
}

const getSkuEffectivePrice = (sku: PmsSkuStock) => {
  return calcLadderUnitPrice(
    getSkuBasePrice(sku),
    totalBatchQuantity.value || 1,
    sortedLadderList.value,
  ).unitPrice
}

// 批量采购预估总金额
const totalBatchAmount = computed(() => {
  return skuStockList.value.reduce((sum, sku) => {
    const qty = skuQtyMap.value[sku.id] || 0
    if (qty <= 0) return sum
    return sum + getSkuEffectivePrice(sku) * qty
  }, 0)
})

const calcTierPrice = (tier: PmsProductLadder) => {
  if (tier.price && tier.price > 0) return Number(tier.price).toFixed(2)
  const base = Number(product.value.price) || 0
  return Number((base * (tier.discount || 1)).toFixed(2))
}

const formatSkuSpec = (spData: string) => {
  return formatProductAttrText(spData) || '标准规格'
}

// ===== 数据加载 =====

// 加载商品详情数据
const loadData = async (id: number) => {
  if (!id) return

  try {
    const res = await getProductDetailAPI(id)
    if (res.data) {
      const data = res.data
      product.value = data.product
      skuStockList.value = data.skuStockList || []
      productLadderList.value = data.productLadderList || []
      brand.value = data.brand

      // 初始化默认批量选择数量（如果只有1个SKU则默认1件，多个SKU初始为0待批量填写）
      const initMap: Record<number, number> = {}
      skuStockList.value.forEach((sku, idx) => {
        initMap[sku.id] = skuStockList.value.length === 1 && idx === 0 ? 1 : 0
      })
      skuQtyMap.value = initMap

      // 初始化原价（如果不存在）
      if (!product.value.originalPrice) {
        product.value.originalPrice = product.value.price
      }

      initImgList()
      initServiceList()
      initSpecList(data)
      initAttrList(data)
      initPromotionTipList(data)
      initProductDesc()
      saveReadHistory()
      initProductCollection()
    }
  } catch (error) {
    console.error('加载商品详情失败:', error)
  }
}

// ===== onLoad =====

// 页面加载
onLoad((options) => {
  // 获取状态栏高度
  const systemInfo = uni.getSystemInfoSync()
  statusBarHeight.value = systemInfo.statusBarHeight || 0

  const id = options?.id ? Number(options.id) : 0
  loadData(id)
})

// 监听页面滚动
onPageScroll((e: { scrollTop: number }) => {
  scrollY.value = e.scrollTop
})

// ===== 初始化方法 =====

// 初始化轮播图列表
const initImgList = () => {
  const tempPics = product.value.albumPics?.split(',') || []
  tempPics.unshift(product.value.pic)
  for (const item of tempPics) {
    if (item != null && item !== '') {
      imgList.value.push(item)
    }
  }
}

// 初始化服务列表
const initServiceList = () => {
  const serviceIds = product.value.serviceIds || ''
  for (const item of defaultServiceList) {
    if (serviceIds.indexOf(String(item.id)) !== -1) {
      serviceList.value.push(item.name)
    }
  }
}

// 初始化商品规格
const initSpecList = (data: any) => {
  const { productAttributeList, productAttributeValueList } = data

  for (const item of productAttributeList) {
    if (item.type === 0) {
      // 规格属性
      specList.value.push({
        id: item.id,
        name: item.name,
        type: item.type,
        handAddStatus: item.handAddStatus,
        inputList: item.inputList,
        productAttributeCategoryId: item.productAttributeCategoryId,
        searchType: item.searchType,
        selectType: item.selectType,
        relatedStatus: item.relatedStatus,
        sort: item.sort,
      })

      if (item.handAddStatus === 1) {
        // 支持手动新增
        const filterValueList = productAttributeValueList.filter(
          (v: PmsProductAttributeValue) => v.productAttributeId === item.id,
        )
        const inputList = filterValueList[0]?.value?.split(',') || []
        for (const val of inputList) {
          specChildList.value.push({ pid: item.id, pname: item.name, name: val })
        }
      } else if (item.handAddStatus === 0) {
        // 不支持手动新增
        const inputList = item.inputList?.split(',') || []
        for (const val of inputList) {
          specChildList.value.push({ pid: item.id, pname: item.name, name: val })
        }
      }
    }
  }

  // 根据SKU筛选可用规格
  const availAbleSpecSet = new Set<string>()
  for (const sku of skuStockList.value) {
    try {
      const spDataArr = JSON.parse(sku.spData)
      for (const sp of spDataArr) {
        availAbleSpecSet.add(sp.value)
      }
    } catch (e) {
      console.error('解析spData失败:', e, sku.spData)
    }
  }

  specChildList.value = specChildList.value.filter((item) => availAbleSpecSet.has(item.name))

  // 规格默认选中第一条
  specList.value.forEach((item) => {
    for (const cItem of specChildList.value) {
      if (cItem.pid === item.id) {
        cItem.selected = true
        specSelected.value.push(cItem)
        changeSpecInfo()
        break
      }
    }
  })
}

// 初始化商品参数
const initAttrList = (data: any) => {
  const { productAttributeList, productAttributeValueList } = data

  for (const item of productAttributeList) {
    if (item.type === 1) {
      // 参数属性
      const filterValueList = productAttributeValueList.filter(
        (v: PmsProductAttributeValue) => v.productAttributeId === item.id,
      )
      const value = filterValueList[0]?.value || ''
      attrList.value.push({ key: item.name, value })
    }
  }
}

// 初始化促销活动信息
const initPromotionTipList = (data: any) => {
  const promotionType = product.value.promotionType

  if (promotionType === 0) {
    promotionTipList.value.push('暂无优惠')
  } else if (promotionType === 1) {
    promotionTipList.value.push('单品优惠')
  } else if (promotionType === 2) {
    promotionTipList.value.push('会员优惠')
  } else if (promotionType === 3) {
    promotionTipList.value.push('多买优惠')
    for (const item of data.productLadderList || []) {
      promotionTipList.value.push(`满${item.count}件打${item.discount * 10}折`)
    }
  } else if (promotionType === 4) {
    promotionTipList.value.push('满减优惠')
    for (const item of data.productFullReductionList || []) {
      promotionTipList.value.push(`满${item.fullPrice}元减${item.reducePrice}元`)
    }
  } else if (promotionType === 5) {
    promotionTipList.value.push('限时优惠')
  }
}

// 初始化商品详情HTML
const initProductDesc = () => {
  let rawhtml = product.value.detailMobileHtml || ''

  // #ifdef H5
  const tempNode = document.createElement('div')
  tempNode.innerHTML = rawhtml
  const imgs = tempNode.getElementsByTagName('img')
  for (let i = 0; i < imgs.length; i++) {
    ;(imgs[i] as HTMLElement).style.width = '100%'
    ;(imgs[i] as HTMLElement).style.height = 'auto'
    ;(imgs[i] as HTMLElement).style.display = 'block'
  }
  desc.value = tempNode.innerHTML
  // #endif

  // #ifndef H5
  desc.value = rawhtml
  // #endif
}

// ===== 业务方法 =====

// 保存浏览记录
const saveReadHistory = () => {
  if (memberStore.hasLogin) {
    createReadHistoryAPI({
      productId: product.value.id,
      productName: product.value.name,
      productPic: product.value.pic,
      productPrice: String(product.value.price),
      productSubTitle: product.value.subTitle,
    })
  }
}

// 初始化收藏状态
const initProductCollection = async () => {
  if (memberStore.hasLogin) {
    try {
      const res = await getProductCollectionDetailAPI({ productId: product.value.id })
      favorite.value = res.data != null
    } catch (error) {
      console.error('查询收藏状态失败:', error)
    }
  }
}

// 规格改变时更新商品信息
const changeSpecInfo = () => {
  const skuStock = getSkuStock()
  if (skuStock) {
    product.value.originalPrice = skuStock.price
    if (product.value.promotionType === 1) {
      // 单品优惠使用促销价，SKU没有促销价时使用商品本身的促销价
      product.value.price = skuStock.promotionPrice ?? skuStock.price
    } else {
      product.value.price = skuStock.price
    }
    product.value.stock = skuStock.stock
  }
}

// 获取当前选中的SKU
const getSkuStock = (): PmsSkuStock | null => {
  for (const sku of skuStockList.value) {
    const spDataArr = JSON.parse(sku.spData)
    const availAbleSpecSet = new Map<string, string>()
    for (const sp of spDataArr) {
      availAbleSpecSet.set(sp.key, sp.value)
    }

    let correctCount = 0
    for (const item of specSelected.value) {
      const value = availAbleSpecSet.get(item.pname)
      if (value != null && value === item.name) {
        correctCount++
      }
    }

    if (correctCount === specSelected.value.length) {
      return sku
    }
  }
  return null
}

// ===== 事件处理方法 =====

// 返回上一页
const handleGoBack = () => {
  uni.navigateBack({ delta: 1 })
}

// 切换规格弹窗
const handleToggleSpec = () => {
  if (specClass.value === 'show') {
    specClass.value = 'hide'
    setTimeout(() => {
      specClass.value = 'none'
    }, 250)
  } else if (specClass.value === 'none') {
    specClass.value = 'show'
  }
}

// 切换属性弹窗
const handleToggleAttr = () => {
  if (attrClass.value === 'show') {
    attrClass.value = 'hide'
    setTimeout(() => {
      attrClass.value = 'none'
    }, 250)
  } else if (attrClass.value === 'none') {
    attrClass.value = 'show'
  }
}

// 打开多SKU批量采购弹窗
const handleOpenBatchModal = (_mode: 'cart' | 'buy') => {
  // 若所有SKU数量均为0，自动为当前选中SKU预填1件方便快速操作
  if (totalBatchQuantity.value === 0 && skuStockList.value.length > 0) {
    const activeSku = getSkuStock() || skuStockList.value[0]
    if (activeSku) {
      skuQtyMap.value[activeSku.id] = 1
    }
  }
  specClass.value = 'show'
}

// 增减SKU采购数量
const adjustSkuQty = (sku: PmsSkuStock, delta: number) => {
  const current = skuQtyMap.value[sku.id] || 0
  const maxStock = sku.stock > 0 ? sku.stock : 999999
  const next = Math.max(0, Math.min(maxStock, current + delta))
  skuQtyMap.value[sku.id] = next
}

// 输入SKU数量
const onSkuQtyInput = (sku: PmsSkuStock, event: any) => {
  const raw = event?.detail?.value
  if (raw === '' || raw === undefined) {
    skuQtyMap.value[sku.id] = 0
    return
  }
  const num = Math.max(0, Math.floor(Number(raw) || 0))
  const maxStock = sku.stock > 0 ? sku.stock : 999999
  skuQtyMap.value[sku.id] = Math.min(maxStock, num)
}

// 失焦校验SKU数量
const onSkuQtyBlur = (sku: PmsSkuStock, event: any) => {
  onSkuQtyInput(sku, event)
}

// 收藏/取消收藏
const handleToggleFavorite = async () => {
  if (!memberStore.hasLogin) {
    handleCheckLogin()
    return
  }

  try {
    if (favorite.value) {
      // 取消收藏
      await deleteProductCollectionAPI({ productId: product.value.id })
      uni.showToast({
        title: '取消收藏成功！',
        icon: 'none',
      })
    } else {
      // 收藏
      await createProductCollectionAPI({
        productId: product.value.id,
        productName: product.value.name,
        productPic: product.value.pic,
        productPrice: String(product.value.price),
        productSubTitle: product.value.subTitle,
      })
      uni.showToast({
        title: '收藏成功！',
        icon: 'none',
      })
    }
    favorite.value = !favorite.value
  } catch (error) {
    console.error('收藏操作失败:', error)
  }
}

// 批量加入采购单 / 立即采购
const handleBatchSubmit = async (goToCart: boolean) => {
  if (!memberStore.hasLogin) {
    handleCheckLogin()
    return
  }

  const selectedSkus = skuStockList.value.filter((sku) => (skuQtyMap.value[sku.id] || 0) > 0)
  if (selectedSkus.length === 0) {
    uni.showToast({
      title: '请至少填写一种规格的采购数量',
      icon: 'none',
    })
    return
  }

  batchSubmitting.value = true
  try {
    for (const sku of selectedSkus) {
      const qty = skuQtyMap.value[sku.id]
      await addCartAPI({
        price: getSkuEffectivePrice(sku),
        productAttr: sku.spData,
        productBrand: product.value.brandName,
        productCategoryId: product.value.productCategoryId,
        productId: product.value.id,
        productName: product.value.name,
        productPic: sku.pic || product.value.pic,
        productSkuCode: sku.skuCode,
        productSkuId: sku.id,
        productSn: product.value.productSn,
        productSubTitle: product.value.subTitle,
        quantity: qty,
      })
    }

    handleToggleSpec()
    if (goToCart) {
      uni.switchTab({
        url: '/pages/cart/cart',
      })
    } else {
      uni.showToast({
        title: `已批量加入 ${selectedSkus.length} 种规格（共 ${totalBatchQuantity.value} 件）`,
        icon: 'none',
        duration: 2000,
      })
    }
  } catch (error) {
    console.error('批量加入采购单失败:', error)
  } finally {
    batchSubmitting.value = false
  }
}

// 跳转到品牌详情页
const handleNavToBrandDetail = () => {
  const id = brand.value.id
  uni.navigateTo({
    url: `/pages/brand/brandDetail?id=${id}`,
  })
}

// 检查登录状态
const handleCheckLogin = () => {
  uni.showModal({
    title: '提示',
    content: '你还没登录，是否要登录？',
    confirmText: '去登录',
    cancelText: '取消',
    success: (res) => {
      if (res.confirm) {
        uni.navigateTo({
          url: '/pages/public/login',
        })
      }
    },
  })
}
</script>

<style lang="scss">
page {
  background: $page-color-base;
  padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
}
</style>

<style lang="scss" scoped>
/* 自定义导航栏 */
.custom-navbar {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 999;

  .navbar-content {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 44px;
    position: relative;
  }

  .nav-back {
    position: absolute;
    left: 20rpx;
    width: 64rpx;
    height: 64rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 50%;
    z-index: 10;

    .back-arrow {
      width: 20rpx;
      height: 20rpx;
      border-left: 4rpx solid currentColor;
      border-bottom: 4rpx solid currentColor;
      transform: rotate(45deg);
      margin-left: 6rpx;
    }
  }

  .nav-title {
    font-size: 34rpx;
    font-weight: bold;
    color: #333;
  }
}

.icon-you {
  font-size: $font-base + 2rpx;
  color: #888;
}

/* 轮播图 */
.carousel {
  height: 722rpx;
  position: relative;

  swiper {
    height: 100%;
  }

  .image-wrapper {
    width: 100%;
    height: 100%;
  }

  .swiper-item {
    display: flex;
    justify-content: center;
    align-content: center;
    height: 750rpx;
    overflow: hidden;

    image {
      width: 100%;
      height: 100%;
    }
  }
}

/* 标题简介 */
.introduce-section {
  background: #fff;
  padding: 20rpx 30rpx;

  .title {
    font-size: 32rpx;
    color: $font-color-dark;
    height: 50rpx;
    line-height: 50rpx;
  }

  .title2 {
    font-size: 28rpx;
    color: $font-color-light;
    height: 46rpx;
    line-height: 46rpx;
  }

  .price-box {
    display: flex;
    align-items: baseline;
    min-height: 64rpx;
    padding: 10rpx 0;
    font-size: 26rpx;
    color: $uni-color-primary;
  }

  .price {
    font-size: 40rpx;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .m-price {
    margin: 0 12rpx;
    color: $font-color-light;
    text-decoration: line-through;
  }

  .ladder-badge {
    margin-left: 12rpx;
    padding: 4rpx 12rpx;
    font-size: 20rpx;
    color: #165DFF;
    background: #E8F2FF;
    border-radius: 6rpx;
    font-weight: 500;
  }

  .ladder-panel {
    margin: 12rpx 0 16rpx;
    padding: 18rpx 20rpx;
    background: #F4F7FC;
    border: 1rpx solid #DCE6F9;
    border-radius: 12rpx;

    .ladder-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14rpx;
    }

    .ladder-title {
      font-size: 24rpx;
      font-weight: 600;
      color: #0F294A;
    }

    .ladder-tip {
      font-size: 22rpx;
      color: #D97706;

      &.active {
        color: #10B981;
        font-weight: 500;
      }
    }

    .ladder-tiers {
      display: flex;
      flex-wrap: wrap;
      gap: 14rpx;
    }

    .ladder-tier-item {
      flex: 1;
      min-width: 170rpx;
      padding: 12rpx 14rpx;
      background: #fff;
      border: 1rpx solid #E5E7EB;
      border-radius: 8rpx;
      display: flex;
      flex-direction: column;
      gap: 4rpx;

      &.active {
        border-color: #165DFF;
        background: #E8F2FF;

        .tier-price {
          color: #165DFF;
        }
      }

      .tier-qty {
        font-size: 22rpx;
        color: #606266;
      }

      .tier-price {
        font-size: 28rpx;
        font-weight: 700;
        color: #1F2937;
        font-variant-numeric: tabular-nums;
      }

      .tier-fold {
        font-size: 20rpx;
        color: #165DFF;
      }
    }
  }

  .bot-row {
    display: flex;
    align-items: center;
    height: 50rpx;
    font-size: $font-sm;
    color: $font-color-light;

    text {
      flex: 1;
    }
  }
}

/* 商品规格列表 */
.c-list {
  font-size: $font-sm + 2rpx;
  color: $font-color-base;
  background: #fff;

  .c-row {
    display: flex;
    align-items: center;
    padding: 20rpx 30rpx;
    position: relative;
  }

  .tit {
    width: 140rpx;
  }

  .con {
    flex: 1;
    color: $font-color-dark;

    .selected-text {
      margin-right: 10rpx;

      &.primary {
        color: $uni-color-primary;
        font-weight: 500;
      }
    }
  }

  .bz-list {
    height: 40rpx;
    font-size: $font-sm + 2rpx;
    color: $font-color-dark;

    text {
      display: inline-block;
      margin-right: 30rpx;
    }
  }

  .con-list {
    flex: 1;
    display: flex;
    flex-direction: column;
    color: $font-color-dark;
    line-height: 40rpx;
  }

  .red {
    color: $uni-color-primary;
  }
}

/* 评价 */
.eva-section {
  display: flex;
  flex-direction: column;
  padding: 20rpx 30rpx;
  background: #fff;
  margin-top: 16rpx;

  .e-header {
    display: flex;
    align-items: center;
    height: 70rpx;
    font-size: $font-sm + 2rpx;
    color: $font-color-light;

    .tit {
      font-size: $font-base + 2rpx;
      color: $font-color-dark;
      margin-right: 4rpx;
    }

    .tip {
      flex: 1;
      text-align: right;
    }

    .icon-you {
      margin-left: 10rpx;
    }
  }
}

.eva-box {
  display: flex;
  padding: 20rpx 0;

  .portrait {
    flex-shrink: 0;
    width: 80rpx;
    height: 80rpx;
    border-radius: 100px;
  }

  .right {
    flex: 1;
    display: flex;
    flex-direction: column;
    font-size: $font-base;
    color: $font-color-base;
    padding-left: 26rpx;

    .con {
      font-size: $font-base;
      color: $font-color-dark;
      padding: 20rpx 0;
    }

    .bot {
      display: flex;
      justify-content: space-between;
      font-size: $font-sm;
      color: $font-color-light;
    }
  }
}

/* 品牌信息 */
.brand-info {
  margin-top: 16rpx;
  background-color: #fff;
  display: flex;
  flex-direction: column;

  .brand-box {
    display: flex;
    align-items: center;
    padding: 30rpx 50rpx;

    .image-wrapper {
      width: 210rpx;
      height: 70rpx;

      image {
        width: 100%;
        height: 100%;
      }
    }

    .title {
      flex: 1;
      display: flex;
      flex-direction: column;
      font-size: $font-lg + 4rpx;
      margin-left: 30rpx;
      color: $font-color-dark;

      text:last-child {
        font-size: $font-sm;
        color: $font-color-light;
        margin-top: 8rpx;
      }
    }
  }

  .d-header {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 80rpx;
    font-size: $font-base + 2rpx;
    color: $font-color-dark;
    position: relative;

    text {
      padding: 0 20rpx;
      background: #fff;
      position: relative;
      z-index: 1;
    }

    &:after {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translateX(-50%);
      width: 300rpx;
      height: 0;
      content: '';
      border-bottom: 1px solid #ccc;
    }
  }
}

/* 图文详情 */
.detail-desc {
  background: #fff;
  margin-top: 16rpx;

  .d-header {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 80rpx;
    font-size: $font-base + 2rpx;
    color: $font-color-dark;
    position: relative;

    text {
      padding: 0 20rpx;
      background: #fff;
      position: relative;
      z-index: 1;
    }

    &:after {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translateX(-50%);
      width: 300rpx;
      height: 0;
      content: '';
      border-bottom: 1px solid #ccc;
    }
  }
}

.detail-desc:deep(img) {
  width: 100%;
  height: auto;
}

/* 弹出层 */
.popup {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 99;

  &.show {
    display: block;

    .mask {
      animation: showPopup 0.2s linear both;
    }

    .layer {
      animation: showLayer 0.2s linear both;
    }
  }

  &.hide {
    .mask {
      animation: hidePopup 0.2s linear both;
    }

    .layer {
      animation: hideLayer 0.2s linear both;
    }
  }

  &.none {
    display: none;
  }

  .mask {
    position: fixed;
    top: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
    background-color: rgba(0, 0, 0, 0.4);
  }

  .layer {
    position: fixed;
    z-index: 99;
    bottom: 0;
    width: 100%;
    min-height: 40vh;
    border-radius: 10rpx 10rpx 0 0;
    background-color: #fff;

    .btn {
      height: 66rpx;
      line-height: 66rpx;
      border-radius: 100rpx;
      background: $uni-color-primary;
      font-size: $font-base + 2rpx;
      color: #fff;
      margin: 30rpx auto 20rpx;
    }
  }

  .no-padding {
    padding: 0rpx 0rpx;
  }
}

/* 规格选择弹窗内容 - 与源项目一致，放在顶层 */
.attr-content {
  padding: 10rpx 30rpx;

  .a-t {
    display: flex;

    image {
      width: 170rpx;
      height: 170rpx;
      flex-shrink: 0;
      margin-top: -40rpx;
      border-radius: 8rpx;
    }

    .right {
      display: flex;
      flex-direction: column;
      padding-left: 24rpx;
      font-size: $font-sm + 2rpx;
      color: $font-color-base;
      line-height: 42rpx;

      .price {
        font-size: $font-lg;
        color: $uni-color-primary;
        margin-bottom: 10rpx;
      }

      .selected-text {
        margin-right: 10rpx;
      }
    }
  }

  .attr-list {
    display: flex;
    flex-direction: column;
    font-size: $font-base + 2rpx;
    color: $font-color-base;
    padding-top: 30rpx;
    padding-left: 10rpx;
  }

  .item-list {
    padding: 20rpx 0 0;
    display: flex;
    flex-wrap: wrap;
  }
}

@keyframes showPopup {
  0% {
    opacity: 0;
  }

  100% {
    opacity: 1;
  }
}

@keyframes hidePopup {
  0% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

@keyframes showLayer {
  0% {
    transform: translateY(120%);
  }

  100% {
    transform: translateY(0%);
  }
}

@keyframes hideLayer {
  0% {
    transform: translateY(0);
  }

  100% {
    transform: translateY(120%);
  }
}

/* 底部操作菜单 */
.page-bottom {
  position: fixed;
  left: 30rpx;
  bottom: calc(30rpx + env(safe-area-inset-bottom));
  z-index: 95;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 690rpx;
  height: 100rpx;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 20rpx 0 rgba(0, 0, 0, 0.5);
  border-radius: 16rpx;

  .p-b-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-size: $font-sm;
    color: $font-color-base;
    width: 96rpx;
    height: 80rpx;

    // navigator 组件渲染为 <a class="navigator-wrap">，需同步 flex 布局
    :deep(.navigator-wrap) {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
    }

    .yticon {
      font-size: 40rpx;
      line-height: 48rpx;
      color: $font-color-light;
    }

    &.active,
    &.active .yticon {
      color: $uni-color-primary;
    }

    .icon-fenxiang2 {
      font-size: 42rpx;
      transform: translateY(-2rpx);
    }

    .icon-shoucang {
      font-size: 46rpx;
    }
  }

  .action-btn-group {
    display: flex;
    height: 76rpx;
    border-radius: 100px;
    overflow: hidden;
    box-shadow: 0 8rpx 20rpx rgba(22, 93, 255, 0.28);
    background: linear-gradient(to right, #3B82F6, #165DFF);
    margin-left: 20rpx;
    position: relative;

    &:after {
      content: '';
      position: absolute;
      top: 50%;
      right: 50%;
      transform: translateY(-50%);
      height: 28rpx;
      width: 0;
      border-right: 1px solid rgba(255, 255, 255, 0.45);
    }

    .action-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 180rpx;
      height: 100%;
      font-size: $font-base;
      padding: 0;
      border-radius: 0;
      background: transparent;
      color: #fff;
    }
  }
}

/* 多SKU批量采购弹窗样式 */
.batch-layer {
  max-height: 82vh;
  display: flex;
  flex-direction: column;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom)) !important;

  .batch-title {
    font-size: 28rpx;
    font-weight: 600;
    color: $font-color-dark;
    max-width: 440rpx;
    margin-bottom: 6rpx;
  }

  .ladder-badge {
    margin-left: 10rpx;
    padding: 2rpx 10rpx;
    font-size: 20rpx;
    color: #165DFF;
    background: #E8F2FF;
    border-radius: 6rpx;
    font-weight: 500;
  }
}

.modal-ladder-bar {
  margin-top: 18rpx;
  padding: 12rpx 18rpx;
  background: #F4F7FC;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  font-size: 22rpx;

  .bar-label {
    color: #0F294A;
    font-weight: 600;
  }

  .bar-info {
    color: #D97706;
    flex: 1;

    &.hit {
      color: #10B981;
      font-weight: 500;
    }
  }
}

.batch-sku-scroll {
  max-height: 46vh;
  margin-top: 16rpx;
}

.batch-sku-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #EBEEF5;
  gap: 16rpx;

  .sku-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  .sku-name {
    font-size: 26rpx;
    font-weight: 500;
    color: #1F2937;
    word-break: break-all;
  }

  .sku-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 14rpx;
    font-size: 22rpx;
    color: #86909C;
  }

  .sku-price {
    font-size: 26rpx;
    font-weight: 700;
    color: #165DFF;
    font-variant-numeric: tabular-nums;
  }

  .sku-qty-ctrl {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10rpx;
    flex-shrink: 0;
  }

  .qty-stepper {
    display: flex;
    align-items: center;
    background: #F4F6F9;
    border: 1rpx solid #DCE1E6;
    border-radius: 8rpx;
    overflow: hidden;

    .step-btn {
      width: 56rpx;
      height: 54rpx;
      line-height: 52rpx;
      text-align: center;
      font-size: 32rpx;
      color: #303133;
      background: #EEF2F6;
    }

    .step-input {
      width: 110rpx;
      height: 54rpx;
      text-align: center;
      font-size: 26rpx;
      color: #1F2937;
      background: #fff;
      font-variant-numeric: tabular-nums;
    }
  }

  .quick-adds {
    display: flex;
    gap: 8rpx;

    .quick-tag {
      padding: 4rpx 12rpx;
      font-size: 20rpx;
      color: #165DFF;
      background: #E8F2FF;
      border-radius: 6rpx;
    }
  }
}

.batch-footer {
  padding-top: 20rpx;
  border-top: 1rpx solid #EBEEF5;
  display: flex;
  flex-direction: column;
  gap: 16rpx;

  .batch-summary {
    display: flex;
    justify-content: space-between;
    align-items: baseline;

    .summary-count {
      font-size: 24rpx;
      color: #606266;
    }

    .summary-amount {
      font-size: 30rpx;
      font-weight: 700;
      color: #165DFF;
      font-variant-numeric: tabular-nums;
    }
  }

  .batch-btns {
    display: flex;
    gap: 20rpx;

    .batch-btn {
      flex: 1;
      height: 76rpx;
      line-height: 76rpx;
      font-size: 28rpx;
      border-radius: 12rpx;
      margin: 0;

      &.secondary {
        background: #E8F2FF;
        color: #165DFF;
      }

      &.primary {
        background: #165DFF;
        color: #fff;
      }
    }
  }
}
</style>

<style lang="scss">
/* 非 scoped 样式 - 规格选项按钮样式 */
/* 在 uni-app H5 端，scoped 样式无法作用于 text 原生组件 */
.attr-content .item-list text {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eee;
  margin-right: 20rpx;
  margin-bottom: 20rpx;
  border-radius: 100rpx;
  min-width: 60rpx;
  height: 60rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  color: #333;
}

.attr-content .item-list text.selected {
  background: #E8F2FF;
  color: #165DFF;
}
</style>
