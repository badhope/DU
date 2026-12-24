<script setup lang="ts">
useHead({
  title: '登录 / 注册',
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'description', content: '登录 Augur，跨设备保存问事报告、应验簿记录与加密出生档案。' },
  ],
})

const route = useRoute()
const { user, refresh, logout } = useCurrentUser()

type Mode = 'login' | 'register'
const mode = ref<Mode>(route.query.mode === 'register' ? 'register' : 'login')
const name = ref('')
const email = ref('')
const password = ref('')
const passwordConfirm = ref('')
const submitting = ref(false)
const errorText = ref('')

const target = computed(() => {
  const raw = String(route.query.redirect ?? '')
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/me'
})

function switchMode(next: Mode) {
  mode.value = next
  errorText.value = ''
  password.value = ''
  passwordConfirm.value = ''
}

async function submit() {
  errorText.value = ''
  const cleanEmail = email.value.trim().toLowerCase()
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errorText.value = '请输入有效的邮箱地址。'
    return
  }
  if (password.value.length < 8) {
    errorText.value = '密码至少需要 8 位，建议使用字母、数字和符号的组合。'
    return
  }
  if (mode.value === 'register') {
    if (!name.value.trim()) {
      errorText.value = '请填写一个昵称。'
      return
    }
    if (password.value !== passwordConfirm.value) {
      errorText.value = '两次输入的密码不一致。'
      return
    }
  }
  submitting.value = true
  try {
    if (mode.value === 'register') {
      await $fetch('/api/auth/sign-up/email', {
        method: 'POST',
        body: { name: name.value.trim(), email: cleanEmail, password: password.value },
      })
    } else {
      await $fetch('/api/auth/sign-in/email', {
        method: 'POST',
        body: { email: cleanEmail, password: password.value },
      })
    }
    await refresh()
    await navigateTo(target.value)
  } catch (error) {
    const data = (error as { data?: { message?: string } })?.data
    if (mode.value === 'login') {
      errorText.value = data?.message ? `登录失败：${friendlyAuthError(data.message)}` : '登录失败，请检查邮箱与密码。'
    } else {
      errorText.value = data?.message ? `注册失败：${friendlyAuthError(data.message)}` : '注册失败，请稍后再试。'
    }
  } finally {
    submitting.value = false
  }
}

function friendlyAuthError(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes('invalid email or password')) return '邮箱或密码不正确'
  if (lower.includes('already exists') || lower.includes('user already')) return '这个邮箱已经注册过，可以直接登录'
  if (lower.includes('password')) return '密码不符合要求（至少 8 位）'
  return message
}
</script>

<template>
  <div class="login-layout container">
    <div class="login-aside">
      <p class="eyebrow">Augur 账号</p>
      <h1>把问过的事，<br />留在可回查的地方</h1>
      <p class="page-desc">
        匿名也能问事；登录之后，报告、应验簿与出生档案才会跨设备保留，并支持在报告里参与投票。我们不用手机号注册，也不接第三方社交登录。
      </p>
      <ul class="prose-list" style="margin-top: 20px">
        <li>邮箱 + 密码，密码至少 8 位</li>
        <li>出生信息单独同意后才加密保存</li>
        <li>可随时在「我的」里删除档案或退出</li>
      </ul>
    </div>

    <div class="card card-pad login-card">
      <template v-if="user">
        <h2 style="font-family: var(--font-serif); font-size: 26px; letter-spacing: 0.05em">你已经登录</h2>
        <p class="form-hint" style="margin-top: 8px">当前账号：{{ user.name }}（{{ user.email }}）</p>
        <div style="display: flex; gap: 10px; margin-top: 20px; flex-wrap: wrap">
          <NuxtLink to="/me" class="btn btn-primary">进入我的</NuxtLink>
          <button type="button" class="btn btn-outline" @click="logout().then(() => refresh())">退出登录</button>
        </div>
      </template>

      <template v-else>
        <div class="auth-tabs" role="tablist">
          <button type="button" role="tab" :aria-selected="mode === 'login'" class="auth-tab" :class="{ active: mode === 'login' }" @click="switchMode('login')">登录</button>
          <button type="button" role="tab" :aria-selected="mode === 'register'" class="auth-tab" :class="{ active: mode === 'register' }" @click="switchMode('register')">注册</button>
        </div>

        <form @submit.prevent="submit">
          <div v-if="mode === 'register'" class="field" style="margin-bottom: 14px">
            <label class="field-label" for="auth-name">昵称</label>
            <input id="auth-name" v-model="name" class="input" type="text" autocomplete="nickname" maxlength="30" placeholder="想被怎么称呼" />
          </div>
          <div class="field" style="margin-bottom: 14px">
            <label class="field-label" for="auth-email">邮箱</label>
            <input id="auth-email" v-model="email" class="input" type="email" autocomplete="email" placeholder="name@example.com" />
          </div>
          <div class="field" style="margin-bottom: 14px">
            <label class="field-label" for="auth-password">密码<small>至少 8 位</small></label>
            <input
              id="auth-password"
              v-model="password"
              class="input"
              type="password"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              placeholder="至少 8 位"
            />
          </div>
          <div v-if="mode === 'register'" class="field" style="margin-bottom: 14px">
            <label class="field-label" for="auth-confirm">确认密码</label>
            <input id="auth-confirm" v-model="passwordConfirm" class="input" type="password" autocomplete="new-password" placeholder="再输入一次" />
          </div>

          <p v-if="errorText" class="status-message error" style="margin-bottom: 12px">{{ errorText }}</p>

          <button type="submit" class="btn btn-primary btn-block" :disabled="submitting">
            {{ submitting ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录' }}
          </button>
        </form>

        <p class="form-hint" style="margin-top: 14px; line-height: 1.8">
          {{ mode === 'login' ? '还没有账号？' : '已经有账号？' }}
          <button type="button" class="link-btn" @click="switchMode(mode === 'login' ? 'register' : 'login')">
            {{ mode === 'login' ? '注册一个' : '直接登录' }}
          </button>
          。注册即表示同意仅将账号用于保存问事记录与档案，不用于营销推送。
        </p>
      </template>
    </div>
  </div>
</template>