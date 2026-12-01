<template>
  <view class="container">
    <!-- 顶部品牌区 -->
    <view class="brand-header">
      <view class="status-bar-placeholder" :style="{ height: statusBarHeight + 'px' }"></view>
      <view class="back-btn yticon icon-zuojiantou-up" @click="navBack"></view>
      <view class="brand-content">
        <text class="brand-logo">Mall</text>
        <text class="brand-sub">品质生活，触手可及</text>
      </view>
    </view>

    <!-- 白色登录卡片 -->
    <view class="login-card">
      <text class="card-title">欢迎回来</text>
      <text class="card-sub">登录后享受专属优惠与服务</text>

      <view class="input-group">
        <view class="input-item">
          <text class="yticon icon-user input-icon"></text>
          <input
            class="input-field"
            type="text"
            v-model="username"
            placeholder="请输入用户名"
            placeholder-class="input-placeholder"
            :maxlength="11"
          />
        </view>
        <view class="input-divider"></view>
        <view class="input-item">
          <text class="yticon icon-mark input-icon"></text>
          <input
            class="input-field"
            v-model="password"
            placeholder="请输入密码"
            placeholder-class="input-placeholder"
            :maxlength="20"
            password
            @confirm="toLogin"
          />
        </view>
      </view>

      <view class="forget-row">
        <text class="forget-link" @click="toRegist('qrcode')">忘记密码？</text>
      </view>

      <button
        class="login-btn"
        :class="{ loading: logining }"
        :disabled="logining"
        @click="toLogin"
      >
        {{ logining ? '登录中...' : '登录' }}
      </button>

      <button class="ghost-btn" @click="toRegist('qrcode')">获取体验账号</button>

      <view class="register-row">
        <text class="register-hint">还没有账号？</text>
        <text class="register-link" @click="toRegist('register')">立即注册</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useMemberStore } from '@/stores/member'

const memberStore = useMemberStore()
const username = ref(uni.getStorageSync('username') || '')
const password = ref(uni.getStorageSync('password') || '')
const logining = ref(false)
const statusBarHeight = ref(uni.getSystemInfoSync().statusBarHeight || 20)

const toLogin = async () => {
  if (!username.value || !password.value) {
    uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
    return
  }
  logining.value = true
  try {
    await memberStore.memberLogin(username.value, password.value)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/index/index' })
      }
    }, 1000)
  } catch {
    uni.showToast({ title: '用户名或密码错误', icon: 'none' })
  } finally {
    logining.value = false
  }
}

const navBack = () => uni.navigateBack()
const toRegist = (mode: 'register' | 'qrcode') => {
  uni.navigateTo({ url: `/pages/public/register?mode=${mode}` })
}
</script>

<style lang="scss">
page {
  background: $base-color;
}
</style>

<style lang="scss" scoped>
.container {
  min-height: 100vh;
  background: linear-gradient(160deg, #E8402A 0%, #c0321f 55%, #2c2c2c 100%);
  display: flex;
  flex-direction: column;
}

/* 顶部品牌区 */
.brand-header {
  padding: 0 40rpx 60rpx;
  position: relative;

  .back-btn {
    position: absolute;
    left: 40rpx;
    top: 0;
    font-size: 44rpx;
    color: rgba(255, 255, 255, 0.9);
    padding: 20rpx 10rpx;
  }
}

.brand-content {
  padding-top: 100rpx;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-left: 10rpx;

  .brand-logo {
    font-size: 96rpx;
    font-weight: 700;
    color: #fff;
    letter-spacing: -2rpx;
    line-height: 1;
  }

  .brand-sub {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.7);
    margin-top: 16rpx;
    letter-spacing: 2rpx;
  }
}

/* 登录卡片 */
.login-card {
  flex: 1;
  background: #fff;
  border-radius: 48rpx 48rpx 0 0;
  padding: 60rpx 48rpx 80rpx;
  display: flex;
  flex-direction: column;

  .card-title {
    font-size: 52rpx;
    font-weight: 700;
    color: #1a1a1a;
    letter-spacing: -1rpx;
  }

  .card-sub {
    font-size: 26rpx;
    color: #999;
    margin-top: 12rpx;
    margin-bottom: 60rpx;
  }
}

/* 输入框组 */
.input-group {
  background: #F7F7F5;
  border-radius: 24rpx;
  padding: 0 32rpx;
  margin-bottom: 24rpx;
}

.input-item {
  display: flex;
  align-items: center;
  height: 112rpx;

  .input-icon {
    font-size: 36rpx;
    color: #bbb;
    margin-right: 24rpx;
    flex-shrink: 0;
  }

  .input-field {
    flex: 1;
    height: 112rpx;
    font-size: 30rpx;
    color: #1a1a1a;
    background: transparent;
  }
}

.input-divider {
  height: 1rpx;
  background: #EBEBEB;
  margin: 0 -32rpx 0 68rpx;
}

.input-placeholder {
  color: #ccc;
  font-size: 30rpx;
}

/* 忘记密码 */
.forget-row {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 48rpx;

  .forget-link {
    font-size: 26rpx;
    color: $base-color;
  }
}

/* 登录按钮 */
.login-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  border-radius: 999rpx;
  background: $base-color;
  color: #fff;
  font-size: 32rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
  border: none;
  box-shadow: 0 12rpx 32rpx rgba(232, 64, 42, 0.35);

  &.loading {
    opacity: 0.75;
  }

  &::after {
    border: none;
    border-radius: 999rpx;
  }
}

/* 体验账号按钮 */
.ghost-btn {
  width: 100%;
  height: 96rpx;
  line-height: 96rpx;
  border-radius: 999rpx;
  background: transparent;
  color: $base-color;
  font-size: 30rpx;
  border: 2rpx solid $base-color;
  margin-top: 24rpx;
  box-sizing: border-box;

  &::after {
    border: none;
    border-radius: 999rpx;
  }
}

/* 注册行 */
.register-row {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 40rpx;

  .register-hint {
    font-size: 26rpx;
    color: #999;
  }

  .register-link {
    font-size: 26rpx;
    color: $base-color;
    margin-left: 8rpx;
    font-weight: 500;
  }
}
</style>
