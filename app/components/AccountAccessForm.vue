<script setup lang="ts">
import { authClient } from '~/utils/auth-client'

const props = defineProps<{ registration?: boolean }>()
const { access, refreshAccess } = useFemoAccess()
const route = useRoute()
const name = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const ready = ref(false)
const message = ref('')
const returnTo = computed(() => {
  const value = route.query.returnTo
  return typeof value === 'string' && /^\/subscribe(?:\?subject=[a-z,]*)?$/.test(value)
    ? value
    : undefined
})
const nextPage = computed(() => returnTo.value ?? (props.registration ? '/subscribe' : '/home'))
const demo = computed(() => Boolean(access.value?.previewEnabled && (!access.value.accountEnabled || route.query.demo === '1')))
const signedIn = computed(() => {
  const account = access.value?.account
  return Boolean(account && (demo.value || !account.preview))
})
const demoRegistration = computed(() => props.registration && demo.value)
const showForm = computed(() => props.registration ? demo.value || access.value?.accountEnabled : access.value?.accountEnabled)
const registerLink = computed(() => ({
  path: '/register',
  query: { returnTo: returnTo.value }
}))
const loginLink = computed(() => ({
  path: '/login',
  query: { returnTo: returnTo.value }
}))

onMounted(() => {
  ready.value = true
})

async function submit() {
  if (!ready.value || busy.value) return
  if (props.registration && !name.value.trim()) {
    message.value = 'Введи имя.'
    return
  }

  busy.value = true
  message.value = ''
  try {
    if (demoRegistration.value) {
      await $fetch('/api/preview', { method: 'POST', body: { sample: false, name: name.value.trim() } })
    } else {
      const credentials = { email: email.value.trim(), password: password.value }
      const result = props.registration
        ? await authClient.signUp.email({ ...credentials, name: name.value.trim() })
        : await authClient.signIn.email(credentials)
      if (result.error) {
        message.value = props.registration
          ? 'Не удалось создать аккаунт. Проверь данные или войди, если уже регистрировался.'
          : 'Проверь электронную почту и пароль.'
        return
      }
    }

    const learner = await refreshAccess()
    if (!learner.account) {
      message.value = 'Не удалось открыть аккаунт. Попробуй ещё раз.'
      return
    }
    await navigateTo(nextPage.value)
  } catch {
    message.value = 'Сервис временно недоступен. Попробуй ещё раз.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="studio-public-container signup-page">
    <section
      class="signup-panel"
      aria-labelledby="signup-title"
    >
      <ol
        v-if="registration"
        class="signup-steps"
        aria-label="Шаги подключения"
      >
        <li aria-current="step">
          <span aria-hidden="true">1</span> Аккаунт
        </li>
        <li>
          <span aria-hidden="true">2</span> Предметы
        </li>
      </ol>
      <header class="signup-heading">
        <p
          v-if="!registration"
          class="signup-label"
        >
          <UIcon
            name="i-lucide-user-round"
            aria-hidden="true"
          /> Личный кабинет
        </p>
        <h1 id="signup-title">
          {{ registration ? 'Создай аккаунт' : 'Войти в FEMO' }}
        </h1>
        <p>{{ registration ? 'Затем выбери предметы, которые хочешь изучать.' : returnTo ? 'После входа вернёшься к выбранным предметам.' : 'Продолжи обучение в своём кабинете.' }}</p>
      </header>

      <div
        v-if="signedIn"
        class="signup-state"
      >
        <p>Ты уже {{ access?.account?.preview ? 'в демо' : 'в аккаунте' }}.</p>
        <NuxtLink
          class="signup-action"
          :to="nextPage"
        >
          {{ nextPage.startsWith('/subscribe') ? 'Выбрать предметы' : 'Открыть кабинет' }}
          <UIcon
            name="i-lucide-arrow-right"
            aria-hidden="true"
          />
        </NuxtLink>
      </div>

      <form
        v-else-if="showForm"
        class="signup-form"
        :aria-busy="busy"
        @submit.prevent="submit"
      >
        <div
          v-if="demoRegistration"
          class="signup-demo"
        >
          <UIcon
            name="i-lucide-flask-conical"
            aria-hidden="true"
          />
          <div>
            <strong>Демо-регистрация</strong>
            <p>Достаточно имени. Выбор предметов и оплата пройдут в деморежиме.</p>
          </div>
        </div>
        <label
          v-if="registration"
          class="signup-field"
          for="account-name"
        >
          Имя
          <input
            id="account-name"
            v-model="name"
            type="text"
            autocomplete="given-name"
            maxlength="50"
            placeholder="Как к тебе обращаться?"
            :disabled="!ready || busy"
            required
          >
        </label>
        <template v-if="!demoRegistration">
          <label
            class="signup-field"
            for="account-email"
          >
            Электронная почта
            <input
              id="account-email"
              v-model="email"
              type="email"
              autocomplete="username"
              spellcheck="false"
              autocapitalize="none"
              placeholder="name@example.com"
              :disabled="!ready || busy"
              required
            >
          </label>
          <div class="signup-field">
            <label for="account-password">Пароль</label>
            <div class="signup-password">
              <input
                id="account-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="registration ? 'new-password' : 'current-password'"
                :aria-describedby="registration ? 'account-password-hint' : undefined"
                :minlength="registration ? 8 : undefined"
                maxlength="128"
                :disabled="!ready || busy"
                required
              >
              <button
                class="signup-password-toggle"
                type="button"
                :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
                :disabled="!ready || busy"
                @click="showPassword = !showPassword"
              >
                <UIcon
                  :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                  aria-hidden="true"
                />
              </button>
            </div>
            <p
              v-if="registration"
              id="account-password-hint"
              class="signup-hint"
            >
              Минимум 8 символов
            </p>
          </div>
        </template>
        <p
          v-if="message"
          class="signup-error"
          role="alert"
        >
          {{ message }}
        </p>
        <button
          class="signup-action"
          type="submit"
          :disabled="!ready || busy"
        >
          {{ busy ? 'Подожди…' : registration ? 'Выбрать предметы' : 'Войти' }}
          <UIcon
            name="i-lucide-arrow-right"
            aria-hidden="true"
          />
        </button>
      </form>

      <div
        v-else-if="access?.previewEnabled"
        class="signup-state"
      >
        <div class="signup-demo">
          <UIcon
            name="i-lucide-flask-conical"
            aria-hidden="true"
          />
          <div>
            <strong>Демонстрационный кабинет</strong>
            <p>Открой демо и сам выбери предметы для своего кабинета.</p>
          </div>
        </div>
        <NuxtLink
          class="signup-action"
          :to="registerLink"
        >
          Попробовать в демо <UIcon
            name="i-lucide-arrow-right"
            aria-hidden="true"
          />
        </NuxtLink>
      </div>
      <p
        v-else
        class="signup-demo"
      >
        Сервис аккаунтов временно недоступен.
      </p>

      <footer
        v-if="!signedIn"
        class="signup-footer"
      >
        <template v-if="registration && access?.accountEnabled">
          Уже есть аккаунт? <NuxtLink :to="loginLink">Войти</NuxtLink>
        </template>
        <template v-else-if="!registration && access?.accountEnabled">
          Впервые в FEMO? <NuxtLink :to="registerLink">Создать аккаунт</NuxtLink>
        </template>
        <NuxtLink
          v-if="access?.previewEnabled && access.accountEnabled && !demoRegistration"
          :to="{ ...registerLink, query: { ...registerLink.query, demo: '1' } }"
        >{{ registration ? 'Попробовать в демо' : 'Демо' }}</NuxtLink>
      </footer>
    </section>

    <aside
      class="signup-visual"
      aria-label="Программа FEMO для 7 класса"
    >
      <img
        src="/images/femo-science-lab-720.webp"
        width="720"
        height="540"
        alt=""
        fetchpriority="high"
      >
      <FemoMotionBackdrop variant="signup" />
      <div class="signup-visual-copy">
        <p class="signup-visual-kicker">
          <UIcon
            name="i-lucide-graduation-cap"
            aria-hidden="true"
          /> 7 класс
        </p>
        <h2>Математика и науки</h2>
        <p>Физика, алгебра, геометрия, химия и биология. Выбирай те предметы, которые нужны тебе.</p>
      </div>
    </aside>
  </div>
</template>
