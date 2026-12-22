<template>
  <view class="app">
    <!-- 支付金额 -->
    <view class="price-box">
      <text class="pay-label">应付金额</text>
      <text class="price">{{ orderInfo.payAmount?.toFixed ? orderInfo.payAmount.toFixed(2) : orderInfo.payAmount }}</text>
      <text class="order-sn" v-if="orderInfo.orderSn">订单号：{{ orderInfo.orderSn }}</text>
    </view>

    <!-- 支付方式列表 -->
    <view class="pay-type-list">
      <!-- 对公银行转账（B端首选） -->
      <view class="type-item b-b" @click="handleChangePayType(3)">
        <text class="icon yticon icon-currency bank-icon"></text>
        <view class="con">
          <text class="tit">对公银行转账</text>
          <text>企业对公结算，支持开具增值税发票</text>
        </view>
        <label class="radio">
          <radio name="payType" value="" :color="baseColor" :checked="payType == 3" />
        </label>
      </view>
      <!-- 支付宝 -->
      <view class="type-item b-b" @click="handleChangePayType(1)">
        <text class="icon yticon icon-alipay"></text>
        <view class="con">
          <text class="tit">支付宝支付</text>
          <text>适用于小额零星采购</text>
        </view>
        <label class="radio">
          <radio name="payType" value="" :color="baseColor" :checked="payType == 1" />
        </label>
      </view>
      <!-- 微信支付 -->
      <view class="type-item" @click="handleChangePayType(2)">
        <text class="icon yticon icon-weixinzhifu"></text>
        <view class="con">
          <text class="tit">微信支付</text>
          <text>适用于小额零星采购</text>
        </view>
        <label class="radio">
          <radio name="payType" value="" :color="baseColor" :checked="payType == 2" />
        </label>
      </view>
    </view>

    <!-- 对公银行转账详情面板 -->
    <view class="bank-panel" v-if="payType == 3">
      <view class="bank-title">收款账户信息</view>
      <view class="bank-row">
        <text class="bank-label">收款方名称</text>
        <view class="bank-val-row">
          <text class="bank-val" selectable>{{ bankInfo.accountName }}</text>
          <text class="copy-btn" @click="handleCopy(bankInfo.accountName)">复制</text>
        </view>
      </view>
      <view class="bank-row">
        <text class="bank-label">开户银行</text>
        <view class="bank-val-row">
          <text class="bank-val" selectable>{{ bankInfo.bankName }}</text>
          <text class="copy-btn" @click="handleCopy(bankInfo.bankName)">复制</text>
        </view>
      </view>
      <view class="bank-row">
        <text class="bank-label">银行账号</text>
        <view class="bank-val-row">
          <text class="bank-val" selectable>{{ bankInfo.accountNo }}</text>
          <text class="copy-btn" @click="handleCopy(bankInfo.accountNo)">复制</text>
        </view>
      </view>
      <view class="bank-row">
        <text class="bank-label">汇款备注</text>
        <view class="bank-val-row">
          <text class="bank-val remark" selectable>{{ bankInfo.remark }}</text>
          <text class="copy-btn" @click="handleCopy(bankInfo.remark)">复制</text>
        </view>
      </view>
      <view class="bank-tip">
        <text class="yticon icon-mark tip-icon"></text>
        <text>转账完成后请填写以下凭证信息，以便财务核销</text>
      </view>

      <!-- 凭证填写区 -->
      <view class="voucher-section">
        <view class="voucher-row">
          <text class="voucher-label">付款账户</text>
          <input
            class="voucher-input"
            type="text"
            v-model="voucherForm.payerAccountName"
            placeholder="请输入付款方账户名称"
            placeholder-class="v-placeholder"
          />
        </view>
        <view class="voucher-row">
          <text class="voucher-label">银行流水号</text>
          <input
            class="voucher-input"
            type="text"
            v-model="voucherForm.transferReference"
            placeholder="请输入银行流水号/交易参考号"
            placeholder-class="v-placeholder"
          />
        </view>
      </view>
    </view>

    <text class="mix-btn" @click="handleConfirmPay">
      {{ payType == 3 ? '提交转账凭证' : '确认支付' }}
    </text>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getOrderDetailAPI, payOrderSuccessAPI } from '@/apis/order'
import type { OmsOrderDetail } from '@/types/order'
import { saveOrderB2BMeta } from '@/utils/procurement'

const USE_ALIPAY = import.meta.env.VITE_USE_ALIPAY === 'true'
const baseColor = '#E8402A'

// ===== 收款账户信息（实际项目中应从后端接口获取） =====
const bankInfo = {
  accountName: '武汉心愿商城科技有限公司',
  bankName: '中国工商银行武汉光谷支行',
  accountNo: '6222 0000 1234 5678 999',
  remark: `请备注订单号`,
}

// ===== 页面数据 =====
const orderId = ref<number | null>(null)
const payType = ref(3) // 默认选中对公转账
const orderInfo = ref<Partial<OmsOrderDetail>>({})

// 对公转账凭证表单
const voucherForm = reactive({
  payerAccountName: '',
  transferReference: '',
})

// ===== 数据加载 =====
const loadData = async () => {
  try {
    const res = await getOrderDetailAPI(orderId.value!)
    orderInfo.value = res.data
    // 更新汇款备注中的订单号
    bankInfo.remark = `请备注订单号 ${res.data.orderSn || ''}`
  } catch (e) {
    console.error('加载订单详情失败', e)
  }
}

onLoad(async (options: any) => {
  orderId.value = options.orderId
  loadData()
})

// ===== 事件处理方法 =====
const handleChangePayType = (type: number) => {
  payType.value = type
}

// 一键复制
const handleCopy = (text: string) => {
  uni.setClipboardData({
    data: text,
    success: () => uni.showToast({ title: '已复制', icon: 'success' }),
  })
}

// 确认支付
const handleConfirmPay = async () => {
  // 对公银行转账流程
  if (payType.value === 3) {
    if (!voucherForm.transferReference) {
      uni.showToast({ title: '请填写银行流水号', icon: 'none' })
      return
    }
    // 保存凭证到本地（后续可扩展为上传接口）
    if (orderId.value) {
      saveOrderB2BMeta(orderId.value, {
        bankTransfer: {
          orderId: orderId.value,
          payerAccountName: voucherForm.payerAccountName,
          transferReference: voucherForm.transferReference,
          voucherPics: [],
          submitTime: new Date().toISOString(),
        },
      })
    }
    // 标记订单为待审核状态（调用支付成功接口，payType=3）
    try {
      await payOrderSuccessAPI({ orderId: orderId.value!, payType: 3 })
      uni.showToast({ title: '凭证已提交，等待财务核销', icon: 'success' })
      setTimeout(() => {
        uni.redirectTo({ url: '/pages/money/paySuccess' })
      }, 1500)
    } catch (e) {
      console.error('提交凭证失败', e)
    }
    return
  }

  // 支付宝 H5 流程
  // #ifdef H5
  if (USE_ALIPAY && payType.value === 1) {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
    window.location.href =
      apiBaseUrl +
      '/alipay/webPay?outTradeNo=' +
      orderInfo.value.orderSn +
      '&subject=' +
      orderInfo.value.receiverName +
      '的采购订单' +
      '&totalAmount=' +
      orderInfo.value.totalAmount
    return
  }
  // #endif

  // 其他在线支付
  try {
    await payOrderSuccessAPI({ orderId: orderId.value!, payType: payType.value })
    uni.redirectTo({ url: '/pages/money/paySuccess' })
  } catch (e) {
    console.error('支付失败', e)
  }
}
</script>

<style lang="scss" scoped>
.app {
  width: 100%;
  min-height: 100vh;
  background: $page-color-base;
}

.price-box {
  background: linear-gradient(160deg, $base-color 0%, #c0321f 100%);
  padding: 60rpx 40rpx 50rpx;
  display: flex;
  flex-direction: column;
  align-items: center;

  .pay-label {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.8);
    margin-bottom: 16rpx;
  }

  .price {
    font-size: 72rpx;
    font-weight: 700;
    color: #fff;
    letter-spacing: -1rpx;

    &:before {
      content: '¥';
      font-size: 40rpx;
      font-weight: 400;
      margin-right: 4rpx;
    }
  }

  .order-sn {
    font-size: 22rpx;
    color: rgba(255, 255, 255, 0.6);
    margin-top: 16rpx;
  }
}

.pay-type-list {
  margin-top: 20rpx;
  background: #fff;
  border-radius: 20rpx;
  margin: 20rpx 24rpx 0;
  overflow: hidden;

  .type-item {
    min-height: 112rpx;
    padding: 20rpx 32rpx;
    display: flex;
    align-items: center;
    gap: 24rpx;
    font-size: 26rpx;
  }

  .icon {
    font-size: 52rpx;
    width: 60rpx;
    flex-shrink: 0;
  }

  .bank-icon {
    color: $base-color;
  }

  .icon-weixinzhifu {
    color: #36cb59;
  }

  .icon-alipay {
    color: #01aaef;
  }

  .tit {
    font-size: $font-base;
    font-weight: 500;
    color: $font-color-dark;
    margin-bottom: 6rpx;
  }

  .con {
    flex: 1;
    display: flex;
    flex-direction: column;
    font-size: $font-sm;
    color: $font-color-light;
  }
}

/* 对公账户信息面板 */
.bank-panel {
  margin: 20rpx 24rpx 0;
  background: #fff;
  border-radius: 20rpx;
  overflow: hidden;
  padding-bottom: 8rpx;

  .bank-title {
    font-size: $font-base;
    font-weight: 600;
    color: $font-color-dark;
    padding: 28rpx 32rpx 16rpx;
    border-bottom: 1rpx solid $border-color-light;
  }

  .bank-row {
    padding: 20rpx 32rpx;
    border-bottom: 1rpx solid $border-color-light;
  }

  .bank-label {
    font-size: $font-sm;
    color: $font-color-light;
    display: block;
    margin-bottom: 8rpx;
  }

  .bank-val-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .bank-val {
    font-size: $font-base;
    color: $font-color-dark;
    flex: 1;
    font-variant-numeric: tabular-nums;
    letter-spacing: 1rpx;

    &.remark {
      color: $base-color;
      font-weight: 500;
    }
  }

  .copy-btn {
    font-size: $font-sm;
    color: $base-color;
    border: 1rpx solid $base-color;
    border-radius: 999rpx;
    padding: 4rpx 20rpx;
    flex-shrink: 0;
    margin-left: 20rpx;
  }

  .bank-tip {
    display: flex;
    align-items: flex-start;
    gap: 12rpx;
    padding: 20rpx 32rpx;
    background: rgba(232, 64, 42, 0.04);
    margin: 12rpx 24rpx;
    border-radius: 12rpx;

    .tip-icon {
      font-size: 28rpx;
      color: $base-color;
      flex-shrink: 0;
      margin-top: 2rpx;
    }

    text:last-child {
      font-size: $font-sm;
      color: $font-color-base;
      line-height: 1.6;
    }
  }
}

/* 凭证填写区 */
.voucher-section {
  padding: 0 32rpx 16rpx;

  .voucher-row {
    display: flex;
    align-items: center;
    padding: 20rpx 0;
    border-bottom: 1rpx solid $border-color-light;
  }

  .voucher-label {
    font-size: $font-sm;
    color: $font-color-dark;
    width: 160rpx;
    flex-shrink: 0;
  }

  .voucher-input {
    flex: 1;
    font-size: $font-sm;
    color: $font-color-dark;
    text-align: right;
    height: 72rpx;
  }
}

.v-placeholder {
  color: #ccc;
}

.mix-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(100% - 48rpx);
  height: 96rpx;
  margin: 48rpx 24rpx 60rpx;
  font-size: $font-lg;
  font-weight: 600;
  color: #fff;
  background: $base-color;
  border-radius: 999rpx;
  box-shadow: 0 12rpx 32rpx rgba(232, 64, 42, 0.35);
  letter-spacing: 4rpx;
}
</style>
