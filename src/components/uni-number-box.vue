<template>
  <view class="uni-numbox">
    <view class="uni-numbox-minus" @click="_calcValue('subtract')">
      <text class="yticon icon-jianhao" :class="minDisabled ? 'uni-numbox-disabled' : ''"></text>
    </view>
    <input
      class="uni-numbox-value"
      type="number"
      :disabled="disabled"
      :value="inputValue"
      @blur="_onBlur"
    />
    <view class="uni-numbox-plus" @click="_calcValue('add')">
      <text class="yticon icon-jia" :class="maxDisabled ? 'uni-numbox-disabled' : ''"></text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  isMax?: boolean
  isMin?: boolean
  index?: number
  value?: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}>()

const emit = defineEmits<{
  eventChange: [{ number: number; index: number }]
}>()

const inputValue = ref(props.value ?? 1)
const minDisabled = ref(false)
const maxDisabled = ref(false)

watch(
  () => props.value,
  (val) => {
    if (val !== undefined && val !== inputValue.value) {
      inputValue.value = val
    }
  },
)

watch(
  () => props.isMax,
  (val) => {
    maxDisabled.value = val || false
  },
  { immediate: true },
)

watch(
  () => props.isMin,
  (val) => {
    minDisabled.value = val || false
  },
  { immediate: true },
)

const emitChange = (val: number) => {
  emit('eventChange', {
    number: val,
    index: props.index || 0,
  })
}

const _calcValue = (type: 'subtract' | 'add') => {
  const scale = _getDecimalScale()
  let value = inputValue.value * scale
  let newValue = 0
  const step = (props.step || 1) * scale

  if (type === 'subtract') {
    newValue = value - step
    if (newValue <= (props.min ?? -Infinity)) {
      minDisabled.value = true
    }
    if (newValue < (props.min ?? -Infinity)) {
      newValue = props.min ?? -Infinity
    }
    if (newValue < (props.max ?? Infinity) && maxDisabled.value === true) {
      maxDisabled.value = false
    }
  } else if (type === 'add') {
    newValue = value + step
    if (newValue >= (props.max ?? Infinity)) {
      maxDisabled.value = true
    }
    if (newValue > (props.max ?? Infinity)) {
      newValue = props.max ?? Infinity
    }
    if (newValue > (props.min ?? -Infinity) && minDisabled.value === true) {
      minDisabled.value = false
    }
  }

  if (newValue === value) {
    return
  }
  const finalVal = newValue / scale
  inputValue.value = finalVal
  emitChange(finalVal)
}

const _getDecimalScale = () => {
  let scale = 1
  const step = props.step || 1
  // 浮点型
  if (~~step !== step) {
    scale = Math.pow(10, (step + '').split('.')[1].length)
  }
  return scale
}

const _onBlur = (event: { detail: { value: string } }) => {
  const raw = event.detail.value
  let value = Number(raw)
  const minVal = props.min ?? 1
  const maxVal = props.max ?? Infinity
  if (!raw || Number.isNaN(value) || value < minVal) {
    value = minVal
  } else if (value > maxVal) {
    value = maxVal
  } else {
    value = Math.floor(value)
  }
  inputValue.value = value
  emitChange(value)
}
</script>

<style scoped>
.uni-numbox {
  position: relative;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 260rpx;
  height: 64rpx;
  background: #f4f6f9;
  border-radius: 8rpx;
  border: 1rpx solid #dce1e6;
}

.uni-numbox-minus,
.uni-numbox-plus {
  margin: 0;
  background-color: #eef2f6;
  width: 64rpx;
  height: 100%;
  line-height: 64rpx;
  text-align: center;
  position: relative;
}

.uni-numbox-minus .yticon,
.uni-numbox-plus .yticon {
  font-size: 36rpx;
  color: #555;
}

.uni-numbox-minus {
  border-right: none;
  border-top-left-radius: 6rpx;
  border-bottom-left-radius: 6rpx;
}

.uni-numbox-plus {
  border-left: none;
  border-top-right-radius: 6rpx;
  border-bottom-right-radius: 6rpx;
}

.uni-numbox-value {
  position: relative;
  background-color: #fff;
  width: 132rpx;
  height: 100%;
  text-align: center;
  padding: 0 6rpx;
  font-size: 28rpx;
  font-variant-numeric: tabular-nums;
}

.uni-numbox-disabled.yticon {
  color: #d6d6d6;
}
</style>
