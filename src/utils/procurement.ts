import type { PmsProductLadder } from '@/types/product'

/** 阶梯价计算结果 */
export type LadderPriceResult = {
  /** 实际单价 */
  unitPrice: number
  /** 是否命中阶梯价 */
  isLadderActive: boolean
  /** 当前命中的阶梯档位 */
  activeTier: PmsProductLadder | null
  /** 下一档阶梯优惠提示 */
  nextTierTip: string
  /** 折扣标签（如 "8.5折"） */
  discountLabel: string
}

/** 企业发票表单数据结构 */
export type EnterpriseInvoiceForm = {
  /** 发票类型：0->不开发票；1->增值税普通发票；2->增值税专用发票 */
  billType: 0 | 1 | 2
  /** 发票抬头（企业名称） */
  billHeader: string
  /** 纳税人识别号 */
  taxpayerId: string
  /** 开票内容 */
  billContentType: string
  /** 开户银行（专票必填） */
  bankName: string
  /** 银行账号（专票必填） */
  bankAccount: string
  /** 企业注册地址（专票必填） */
  companyAddress: string
  /** 企业联系电话（专票必填） */
  companyPhone: string
  /** 收票人手机 */
  billReceiverPhone: string
  /** 收票人邮箱 */
  billReceiverEmail: string
}

/** 对公银行转账凭证信息 */
export type BankTransferVoucherInfo = {
  /** 订单ID */
  orderId: number
  /** 汇款账户名称 / 付款人 */
  payerAccountName: string
  /** 银行流水号 / 备注 */
  transferReference: string
  /** 转账凭证图片路径 */
  voucherPics: string[]
  /** 提交时间 */
  submitTime: string
}

/** 订单本地B2B扩展元数据（兼容标准mall后端不持久化额外字段时的回显） */
export type OrderB2BMeta = {
  poNumber?: string
  invoice?: EnterpriseInvoiceForm
  bankTransfer?: BankTransferVoucherInfo
}

/**
 * 格式化折扣显示（例如 0.85 -> 8.5折）
 */
export const formatLadderDiscount = (discount: number): string => {
  if (!discount || discount <= 0 || discount >= 1) return ''
  const fold = Number((discount * 10).toFixed(2))
  return `${fold}折`
}

/**
 * 根据数量计算阶梯采购单价
 */
export const calcLadderUnitPrice = (
  basePrice: number,
  quantity: number,
  ladderList?: PmsProductLadder[],
): LadderPriceResult => {
  const safeBase = Number(basePrice) || 0
  const safeQty = Math.max(0, Number(quantity) || 0)

  if (!ladderList || ladderList.length === 0) {
    return {
      unitPrice: Number(safeBase.toFixed(2)),
      isLadderActive: false,
      activeTier: null,
      nextTierTip: '',
      discountLabel: '',
    }
  }

  const sorted = [...ladderList]
    .filter((t) => t.count > 0)
    .sort((a, b) => a.count - b.count)

  if (sorted.length === 0) {
    return {
      unitPrice: Number(safeBase.toFixed(2)),
      isLadderActive: false,
      activeTier: null,
      nextTierTip: '',
      discountLabel: '',
    }
  }

  let activeTier: PmsProductLadder | null = null
  let nextTier: PmsProductLadder | null = null

  for (const tier of sorted) {
    if (safeQty >= tier.count) {
      activeTier = tier
    } else if (!nextTier) {
      nextTier = tier
    }
  }

  let unitPrice = safeBase
  let discountLabel = ''
  if (activeTier) {
    if (activeTier.price && activeTier.price > 0) {
      unitPrice = activeTier.price
    } else if (activeTier.discount && activeTier.discount > 0 && activeTier.discount < 1) {
      unitPrice = safeBase * activeTier.discount
    }
    discountLabel = formatLadderDiscount(activeTier.discount)
  }

  let nextTierTip = ''
  if (nextTier) {
    const gap = nextTier.count - safeQty
    const nextFold = formatLadderDiscount(nextTier.discount)
    const nextPriceText =
      nextTier.price && nextTier.price > 0
        ? `¥${Number(nextTier.price).toFixed(2)}`
        : nextFold || '阶梯优惠价'
    nextTierTip = `再购 ${gap} 件可享 ${nextPriceText}`
  }

  return {
    unitPrice: Number(unitPrice.toFixed(2)),
    isLadderActive: !!activeTier,
    activeTier,
    nextTierTip,
    discountLabel,
  }
}

/**
 * 格式化商品销售属性 JSON
 */
export const formatProductAttrText = (jsonAttr?: string): string => {
  if (!jsonAttr) return ''
  try {
    const attrArr = JSON.parse(jsonAttr)
    if (!Array.isArray(attrArr)) return jsonAttr
    return attrArr.map((attr: { key: string; value: string }) => `${attr.key}:${attr.value}`).join(' · ')
  } catch {
    return jsonAttr
  }
}

const INVOICE_TEMPLATE_KEY = 'b2b_invoice_template'
const ORDER_B2B_META_PREFIX = 'b2b_order_meta_'

/** 创建默认发票表单 */
export const createDefaultInvoiceForm = (): EnterpriseInvoiceForm => ({
  billType: 0,
  billHeader: '',
  taxpayerId: '',
  billContentType: '商品明细',
  bankName: '',
  bankAccount: '',
  companyAddress: '',
  companyPhone: '',
  billReceiverPhone: '',
  billReceiverEmail: '',
})

/** 保存默认企业发票抬头模板 */
export const saveInvoiceTemplate = (form: EnterpriseInvoiceForm) => {
  try {
    uni.setStorageSync(INVOICE_TEMPLATE_KEY, JSON.stringify(form))
  } catch (e) {
    console.error('保存企业发票模板失败', e)
  }
}

/** 读取默认企业发票抬头模板 */
export const loadInvoiceTemplate = (): EnterpriseInvoiceForm | null => {
  try {
    const raw = uni.getStorageSync(INVOICE_TEMPLATE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as EnterpriseInvoiceForm
  } catch {
    return null
  }
}

/** 构建提交给后端 billContent 字段的摘要字符串 */
export const buildBillContentSummary = (form: EnterpriseInvoiceForm): string => {
  if (form.billType === 0) return ''
  const parts = [`内容:${form.billContentType || '商品明细'}`, `税号:${form.taxpayerId}`]
  if (form.billType === 2) {
    parts.push(`开户行:${form.bankName}`)
    parts.push(`账号:${form.bankAccount}`)
    parts.push(`地址:${form.companyAddress}`)
    parts.push(`电话:${form.companyPhone}`)
  }
  return parts.join(' | ')
}

/** 保存订单 B2B 扩展信息（发票明细/PO单号/对公转账凭证） */
export const saveOrderB2BMeta = (orderId: number, patch: Partial<OrderB2BMeta>) => {
  if (!orderId) return
  try {
    const existing = getOrderB2BMeta(orderId) || {}
    const merged: OrderB2BMeta = { ...existing, ...patch }
    uni.setStorageSync(`${ORDER_B2B_META_PREFIX}${orderId}`, JSON.stringify(merged))
  } catch (e) {
    console.error('保存订单B2B元数据失败', e)
  }
}

/** 获取订单 B2B 扩展信息 */
export const getOrderB2BMeta = (orderId: number): OrderB2BMeta | null => {
  if (!orderId) return null
  try {
    const raw = uni.getStorageSync(`${ORDER_B2B_META_PREFIX}${orderId}`)
    if (!raw) return null
    return JSON.parse(raw) as OrderB2BMeta
  } catch {
    return null
  }
}
