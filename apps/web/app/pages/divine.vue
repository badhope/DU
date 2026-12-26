<script setup lang="ts">
import { parseLongitudeInput } from '~/utils/form'
useHead({
  title: '问事 · 两师独立会诊',
  meta: [{ name: 'description', content: '写下你正在权衡的具体处境，Augur 按确定性盘面生成两师独立会诊、古籍引文与可验证断言。' }],
})

const route = useRoute()
const router = useRouter()
const { user, refresh: refreshUser } = useCurrentUser()

interface ProfileItem {
  id: string
  name: string
  gender: string
  date: string | null
  time: string | null
  longitude: number | null
}

const profiles = ref<ProfileItem[]>([])
const selectedProfileId = ref('')
const profileNotice = ref('')
const profilesReady = ref(false)

const question = ref(String(route.query.q ?? ''))
const domain = ref<string>(String(route.query.domain ?? 'general'))
const includeBirth = ref(false)
const birthDate = ref('')
const birthTime = ref('')
const gender = ref<'female' | 'male' | 'unknown'>('unknown')
const longitude = ref<string | number>('')
const loading = ref(false)
const errorText = ref('')
const safetyText = ref('')
const safetyLevel = ref('')

const domainOptions = DOMAIN_OPTIONS
const genderOptions = [
  { value: 'unknown', label: '不填写' },
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
] as const

const examples = [
  '我在考虑三个月内换工作，应该主动出击还是先稳住现在的位置？',
  '和重要的人沟通时我总在退让，接下来怎样把边界说清楚？',
  '准备一场重要考试，剩余时间该补短板还是稳住长项？',
  '家里在讨论搬家，我该更看重通勤还是更看重长辈照应？',
]

function useExample(text: string) {
  question.value = text
  safetyText.value = ''
}

function applySelectedProfile() {
  const profile = profiles.value.find((item) => item.id === selectedProfileId.value)
  if (!profile || !profile.date || !profile.time) {
    profileNotice.value = ''
    return
  }
  includeBirth.value = true
  birthDate.value = profile.date
  birthTime.value = profile.time
  gender.value = profile.gender === 'female' || profile.gender === 'male' ? profile.gender : 'unknown'
  longitude.value = profile.longitude !== null ? String(profile.longitude) : ''
  profileNotice.value = `已带入档案「${profile.name}」，如信息有变化可直接修改。`
}

function applyProfileFromQuery() {
  const id = String(route.query.profile ?? '')
  if (!id) return
  const profile = profiles.value.find((item) => item.id === id && item.date && item.time)
  if (!profile) return
  selectedProfileId.value = profile.id
  applySelectedProfile()
}

async function loadProfiles() {
  if (!user.value) {
    try {
      await refreshUser()
    } catch {
      /* 未登录时照常使用匿名问事 */
    }
  }
  if (!user.value) {
    profiles.value = []
    profilesReady.value = true
    return
  }
  try {
    const res = await $fetch<{ ok: boolean; data: { items: ProfileItem[] } }>('/api/profile')
    profiles.value = res.data.items.filter((item) => Boolean(item.date && item.time))
    applyProfileFromQuery()
  } catch {
    profiles.value = []
  } finally {
    profilesReady.value = true
  }
}

onMounted(loadProfiles)
watch(
  () => route.query.profile,
  () => applyProfileFromQuery(),
)

async function submit() {
  if (loading.value) return
  errorText.value = ''
  safetyText.value = ''
  const q = question.value.trim()
  if (q.length < 2) {
    errorText.value = '至少写下两个字：你现在最想弄清楚的是什么？'
    return
  }
  if (includeBirth.value && (!birthDate.value || !birthTime.value)) {
    errorText.value = '如果选择补充出生信息，需要同时填写出生日期与时间；也可以不填，只按梅花易数看当下之势。'
    return
  }
  const longitudeResult = parseLongitudeInput(longitude.value)
  if (includeBirth.value && !longitudeResult.ok) {
    errorText.value = longitudeResult.message
    return
  }
  loading.value = true
  try {
    const body: Record<string, unknown> = { question: q, domain: domain.value }
    if (includeBirth.value) {
      body.birth = {
        date: birthDate.value,
        time: birthTime.value,
        gender: gender.value,
        ...(longitudeResult.ok && typeof longitudeResult.value === 'number' ? { longitude: longitudeResult.value } : {}),
      }
    }
    const res = await $fetch<{ ok: boolean; data: { id: string; redirect: string } }>('/api/readings', {
      method: 'POST',
      body,
    })
    await router.push(res.data.redirect)
  } catch (error) {
    const data = (error as { data?: { data?: { code?: string; message?: string; detail?: { level?: string } } } })?.data?.data
    if (data?.code === 'SAFETY_BLOCK') {
      safetyText.value = data.message ?? '这类问题不适合用术数回答。'
      safetyLevel.value = data.detail?.level ?? 'crisis'
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      errorText.value = errorMessage(error, '提交失败，请稍后再试')
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="container">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>问事</span></p>
      <h1 class="page-title">把处境写具体，答案才会有用</h1>
      <p class="page-desc">
        不用把问题想成一道选择题的题干。说清时间范围、现实约束，以及你已经试过什么。不填出生信息也能以梅花易数看当下之势；补充生辰后可加入八字与紫微盘面。
      </p>
    </div>

    <div v-if="safetyText" class="notice-box danger" style="margin-bottom: 22px">
      <div>
        <strong>{{ safetyLevel === 'minor' ? '需要成年人的陪伴' : '这个问题不适合用术数回答' }}</strong>
        <p style="white-space: pre-wrap; margin-top: 8px">{{ safetyText }}</p>
      </div>
    </div>

    <div class="divine-layout">
      <form class="panel" @submit.prevent="submit">
        <h2 class="panel-title">你想问什么？</h2>
        <p class="panel-sub">问题越接近真实处境，报告里的行动建议越不会变成空话。</p>

        <label class="field">
          <span class="field-label">
            <span>你的问题</span>
            <small>{{ question.length }} / 600</small>
          </span>
          <textarea
            v-model="question"
            class="textarea"
            rows="5"
            maxlength="600"
            placeholder="例如：我在考虑今年九月前从行政岗转到产品岗，目前没有完整项目经验，但公司内部可以申请转岗，应该先补作品还是直接申请？"
          />
        </label>

        <div class="field" style="margin-top: 20px">
          <span class="field-label"><span>问题更接近哪个领域？</span><small>用于匹配合适的解读框架</small></span>
          <div class="domain-select-grid" role="group" aria-label="问题领域">
            <button
              v-for="item in domainOptions"
              :key="item.value"
              type="button"
              class="domain-option"
              :class="{ active: domain === item.value }"
              @click="domain = item.value"
            >
              <strong>{{ item.short }}</strong>
              <span>{{ item.hint }}</span>
            </button>
          </div>
        </div>

        <div style="margin-top: 22px; padding-top: 18px; border-top: 1px dashed var(--line-soft)">
          <label class="option-toggle">
            <input v-model="includeBirth" type="checkbox" />
            <span>补充出生信息（可选，用于排八字与紫微盘）</span>
          </label>
          <p class="form-hint" style="margin-top: 6px">
            出生信息属于敏感个人信息，会加密保存。不填写也能生成梅花卦与两师会诊。
          </p>

          <div v-if="includeBirth" class="birth-box">
            <div v-if="profilesReady && user && profiles.length" class="profile-picker">
              <label class="field-label" for="divine-profile">从已保存的出生档案带入<small>仅自己可见</small></label>
              <div class="profile-picker-row">
                <select id="divine-profile" v-model="selectedProfileId" class="select" @change="applySelectedProfile">
                  <option value="">选择一份档案…</option>
                  <option v-for="item in profiles" :key="item.id" :value="item.id">
                    {{ item.name }} · {{ item.date }} {{ item.time }}
                  </option>
                </select>
                <NuxtLink to="/me" class="btn btn-ghost btn-sm">管理档案</NuxtLink>
              </div>
              <p v-if="profileNotice" class="status-message success" style="margin-top: 8px">{{ profileNotice }}</p>
            </div>
            <p v-else-if="profilesReady && user && !profiles.length" class="form-hint" style="margin-bottom: 12px">
              还没有保存过出生档案。<NuxtLink to="/me" style="color: var(--red); text-decoration: underline">去「我的」加密保存一份</NuxtLink>，下次问事可以直接带入。
            </p>
            <p v-else-if="profilesReady && !user" class="form-hint" style="margin-bottom: 12px">
              <NuxtLink to="/login" style="color: var(--red); text-decoration: underline">登录</NuxtLink>后可在「我的」加密保存出生档案，下次问事直接带入。
            </p>
            <div class="form-grid form-grid-3">
              <label class="field">
                <span class="field-label">出生日期</span>
                <input v-model="birthDate" class="input" type="date" />
              </label>
              <label class="field">
                <span class="field-label">出生时间</span>
                <input v-model="birthTime" class="input" type="time" />
              </label>
              <label class="field">
                <span class="field-label">性别<small>影响大运顺逆</small></span>
                <select v-model="gender" class="select">
                  <option v-for="item in genderOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
                </select>
              </label>
              <label class="field span-2">
                <span class="field-label">出生地经度<small>可选，东经为正；用于真太阳时校正</small></span>
                <input v-model="longitude" class="input" type="number" step="0.01" min="70" max="140" placeholder="例如 116.40（北京）" />
              </label>
              <div class="field" style="justify-content: flex-end">
                <p class="form-hint">不确定经度可留空，按东八区标准时排盘。</p>
              </div>
            </div>
          </div>
        </div>

        <div v-if="errorText" class="status-message error" style="margin-top: 18px">{{ errorText }}</div>

        <div style="margin-top: 22px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap">
          <p class="form-hint">提交即表示你理解：本平台提供传统文化研究与自省参考，不构成医疗、法律或投资建议。</p>
          <button type="submit" class="btn btn-primary btn-lg" :disabled="loading">
            {{ loading ? '正在定盘与会诊…' : '生成问事报告 →' }}
          </button>
        </div>
      </form>

      <aside class="side-stack">
        <div class="tip-card">
          <h4>怎样问一个好问题</h4>
          <ol>
            <li>加一个时间范围：未来三个月，还是今年之内？</li>
            <li>说一个现实约束：你手上有什么，必须照顾谁？</li>
            <li>写清你已经试过什么，而不是只问“会不会成”。</li>
            <li>把结果写成可以回看的判断，放进应验簿。</li>
          </ol>
        </div>

        <div class="tip-card">
          <h4>换一种问法</h4>
          <div class="example-list">
            <button v-for="text in examples" :key="text" type="button" class="example-quote" @click="useExample(text)">
              {{ text }}
            </button>
          </div>
        </div>

        <div class="tip-card">
          <h4>报告里会有什么</h4>
          <ul>
            <li>可复核的盘面事实：四柱、紫微十二宫、梅花本互变卦；</li>
            <li>两师独立回答，各用本门体系，不串词；</li>
            <li>古籍引文与核验状态；</li>
            <li>行动建议与带截止日期的应验断言。</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>