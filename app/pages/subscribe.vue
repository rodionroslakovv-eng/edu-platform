<script setup lang="ts">
import type { SubjectSlug, SubscriptionOrder } from '#shared/learning'
import { formatKzt, subjects, subjectSlugs, subscriptionDays } from '#shared/learning'

definePageMeta({ layout: 'public' })
useSeoMeta({ title: 'Подписка' })

const route = useRoute()
const { access, refreshAccess } = useFemoAccess()
const parsedSubjects = typeof route.query.subject === 'string'
  ? route.query.subject.split(',')
  : Object.keys(access.value?.publicDemo ? access.value.subscriptions : {})
const selected = ref<SubjectSlug[]>(subjectSlugs.filter(slug => parsedSubjects.includes(slug)))
const guestStep = ref(1)
const order = ref<SubscriptionOrder>()
const busy = ref(false)
const interactive = ref(false)
const message = ref('')
const unitPrice = computed(() => order.value ? order.value.amount / order.value.subjects.length : access.value?.pricePerSubject ?? null)
const total = computed(() => unitPrice.value === null ? null : selected.value.length * unitPrice.value)
const selectedSubjects = computed(() => subjects.filter(subject => selected.value.includes(subject.slug)))
const redirect = computed(() => selected.value.length ? `/subscribe?subject=${selected.value.join(',')}` : '/subscribe')
const demo = computed(() => access.value?.account?.preview || (access.value?.previewEnabled && !access.value.accountEnabled))
const step = computed(() => access.value?.publicDemo ? guestStep.value : order.value?.status === 'paid' ? 3 : order.value ? 2 : 1)
const stages = computed(() => ['Предметы', access.value?.publicDemo ? 'Подтверждение' : 'Оплата', 'Доступ'])
const stageHeading = useTemplateRef<HTMLHeadingElement>('stage-heading')

async function focusStage() {
  await nextTick()
  stageHeading.value?.focus()
}
const expiryFormat = new Intl.DateTimeFormat('ru-KZ', { day: 'numeric', month: 'long', timeZone: 'Asia/Almaty' })

onMounted(() => {
  interactive.value = true
})

if (!access.value?.publicDemo && typeof route.query.order === 'string' && access.value?.account) {
  const request = useRequestFetch()
  try {
    order.value = await request<SubscriptionOrder>(`/api/subscription/orders/${encodeURIComponent(route.query.order)}`)
    selected.value = [...order.value.subjects]
  } catch {
    message.value = 'Не удалось открыть заказ. Выбери предметы заново.'
  }
}

function toggle(slug: SubjectSlug) {
  if (step.value !== 1 || busy.value) return
  selected.value = selected.value.includes(slug)
    ? selected.value.filter(item => item !== slug)
    : [...selected.value, slug]
}

async function showGuestStep(next: number) {
  guestStep.value = next
  message.value = ''
  await focusStage()
}

async function confirmGuestSubjects() {
  if (busy.value || guestStep.value !== 2 || !selected.value.length) return
  busy.value = true
  message.value = ''
  try {
    await $fetch('/api/preview', { method: 'POST', body: { subjects: selected.value } })
    await refreshAccess()
    await showGuestStep(3)
  } catch {
    message.value = 'Не удалось открыть предметы. Попробуй ещё раз.'
  } finally {
    busy.value = false
  }
}

async function startPreview() {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try {
    await $fetch('/api/preview', { method: 'POST', body: { sample: false } })
    await refreshAccess()
  } catch {
    message.value = 'Демонстрация временно недоступна.'
  } finally {
    busy.value = false
  }
}

async function createOrder() {
  if (busy.value || !selected.value.length) return
  busy.value = true
  message.value = ''
  try {
    order.value = await $fetch<SubscriptionOrder>('/api/subscription/orders', {
      method: 'POST',
      body: { subjects: selected.value }
    })
    await navigateTo({ query: { order: order.value.id } }, { replace: true })
    await focusStage()
  } catch {
    message.value = 'Не удалось создать заказ. Попробуй ещё раз.'
  } finally {
    busy.value = false
  }
}

async function checkOrder(confirmDemo = false) {
  if (!order.value || busy.value) return
  busy.value = true
  message.value = ''
  try {
    const resource = `/api/subscription/orders/${order.value.id}`
    order.value = confirmDemo
      ? await $fetch<SubscriptionOrder>(`${resource}/preview`, { method: 'POST' })
      : await $fetch<SubscriptionOrder>(resource)
    if (order.value.status === 'paid') {
      await refreshAccess()
      await focusStage()
    } else message.value = 'Подтверждение оплаты ещё не получено.'
  } catch {
    message.value = 'Не удалось проверить заказ. Попробуй ещё раз.'
  } finally {
    busy.value = false
  }
}

async function reset() {
  order.value = undefined
  message.value = ''
  await navigateTo({ query: { subject: selected.value.join(',') } }, { replace: true })
  await focusStage()
}
</script>

<template>
  <div class="page-container public-page studio-flow studio-flow-public studio-checkout">
    <header class="studio-flow-heading">
      <p class="studio-flow-kicker">
        <UIcon name="i-lucide-graduation-cap" /> FEMO · 7 класс
      </p>
      <h1>Собери свою подписку</h1>
      <p v-if="access?.publicDemo">
        Выбери от одного до пяти предметов. После подтверждения они появятся в кабинете. На показе доступ бесплатный.
      </p>
      <p v-else>
        Выбери от одного до пяти предметов. Доступ к каждому откроется на {{ subscriptionDays }} дней после подтверждения оплаты.
      </p>
    </header>

    <ol
      class="studio-checkout-steps"
      aria-label="Этапы оформления"
    >
      <li
        v-for="(stage, index) in stages"
        :key="stage"
        :aria-current="step === index + 1 ? 'step' : undefined"
        :data-complete="step > index + 1"
      >
        <span aria-hidden="true">
          <UIcon
            v-if="step > index + 1"
            name="i-lucide-check"
          />
          <template v-else>{{ index + 1 }}</template>
        </span>
        <strong>{{ stage }}</strong>
      </li>
    </ol>

    <div class="studio-flow-grid studio-checkout-grid">
      <section
        v-if="step === 1"
        class="studio-checkout-selection"
        aria-labelledby="checkout-subjects"
      >
        <div class="studio-checkout-heading">
          <h2
            id="checkout-subjects"
            ref="stage-heading"
            tabindex="-1"
          >
            Предметы
          </h2>
          <span aria-live="polite">Выбрано {{ selected.length }} из {{ subjects.length }}</span>
        </div>
        <ul class="studio-checkout-options">
          <li
            v-for="subject in subjects"
            :key="subject.slug"
          >
            <button
              type="button"
              class="studio-checkout-subject"
              :style="{ '--flow-subject': subject.color, '--flow-tint': subject.tint }"
              :aria-pressed="selected.includes(subject.slug)"
              :disabled="!interactive"
              @click="toggle(subject.slug)"
            >
              <span class="studio-flow-icon"><UIcon :name="subject.icon" /></span>
              <span class="studio-checkout-subject-text">
                <strong>{{ subject.title }}</strong>
                <span>{{ subject.description }}</span>
                <small v-if="!access?.publicDemo && access?.subscriptions[subject.slug]">Доступ до {{ expiryFormat.format(new Date(access.subscriptions[subject.slug]!)) }}</small>
              </span>
              <span
                class="studio-checkout-check"
                aria-hidden="true"
              ><UIcon :name="selected.includes(subject.slug) ? 'i-lucide-check' : 'i-lucide-plus'" /></span>
            </button>
          </li>
        </ul>
        <a
          v-if="selected.length"
          class="studio-flow-button studio-flow-secondary studio-checkout-jump"
          href="#checkout-summary"
        >Перейти к оформлению <UIcon name="i-lucide-arrow-down" /></a>
      </section>

      <section
        v-else-if="access?.publicDemo"
        class="studio-flow-card studio-checkout-order"
        aria-labelledby="guest-checkout-heading"
      >
        <span
          class="studio-flow-icon"
          :data-order-paid="step === 3"
        ><UIcon :name="step === 3 ? 'i-lucide-check' : 'i-lucide-list-checks'" /></span>
        <h2
          id="guest-checkout-heading"
          ref="stage-heading"
          tabindex="-1"
        >
          {{ step === 3 ? 'Доступ открыт' : 'Подтверди выбор' }}
        </h2>
        <p v-if="step === 3">
          Выбранные предметы уже в кабинете.
        </p>
        <p v-else>
          Проверь список предметов перед подключением. Реквизиты для оплаты вводить не нужно.
        </p>
        <div class="studio-flow-actions">
          <NuxtLink
            v-if="step === 3"
            to="/home"
            class="studio-flow-button studio-flow-primary"
          >Открыть кабинет <UIcon name="i-lucide-arrow-right" /></NuxtLink>
          <button
            v-else
            type="button"
            class="studio-flow-button studio-flow-primary"
            :disabled="busy"
            @click="confirmGuestSubjects"
          >
            {{ busy ? 'Подключаем…' : 'Подтвердить без оплаты' }}
          </button>
          <button
            type="button"
            class="studio-flow-text-button"
            :disabled="busy"
            @click="showGuestStep(1)"
          >
            Изменить предметы
          </button>
        </div>
        <p
          v-if="message"
          class="studio-flow-message"
          role="status"
        >
          {{ message }}
        </p>
      </section>

      <section
        v-else-if="order"
        class="studio-flow-card studio-checkout-order"
        aria-labelledby="checkout-status"
      >
        <span
          class="studio-flow-icon"
          :data-order-paid="order.status === 'paid'"
        ><UIcon :name="order.status === 'paid' ? 'i-lucide-check' : 'i-lucide-receipt-text'" /></span>
        <h2
          id="checkout-status"
          ref="stage-heading"
          tabindex="-1"
        >
          {{ order.status === 'paid' ? 'Доступ открыт' : 'Заказ создан' }}
        </h2>

        <p
          v-if="order.status === 'paid'"
          role="status"
        >
          Доступ к выбранным предметам открыт. Уроки и тесты уже в кабинете.
        </p>
        <template v-else-if="order.paymentUrl">
          <p>Укажи в Kaspi сумму {{ formatKzt(order.amount) }} и номер заказа в комментарии. После перевода вернись сюда и проверь оплату.</p>
          <div class="studio-checkout-reference">
            <span>Номер заказа</span>
            <code>{{ order.id }}</code>
          </div>
        </template>
        <p v-else-if="access?.account?.preview">
          Подтверди демо-заказ, чтобы открыть выбранные предметы. Платёж здесь имитируется.
        </p>
        <p v-else>
          Как только оплата подтвердится, предметы появятся в кабинете.
        </p>

        <div class="studio-flow-actions">
          <NuxtLink
            v-if="order.status === 'paid'"
            to="/home"
            class="studio-flow-button studio-flow-primary"
          >Открыть кабинет <UIcon name="i-lucide-arrow-right" /></NuxtLink>
          <template v-else>
            <a
              v-if="order.paymentUrl"
              :href="order.paymentUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="studio-flow-button studio-flow-primary"
            >Открыть Kaspi Pay <UIcon name="i-lucide-external-link" /></a>
            <button
              type="button"
              class="studio-flow-button"
              :class="order.paymentUrl ? 'studio-flow-secondary' : 'studio-flow-primary'"
              :disabled="!interactive || busy"
              @click="checkOrder(access?.account?.preview)"
            >
              {{ busy ? 'Проверяем…' : access?.account?.preview ? 'Подтвердить в демо' : 'Проверить оплату' }}
            </button>
          </template>
          <button
            type="button"
            class="studio-flow-text-button"
            :disabled="busy"
            @click="reset"
          >
            Изменить состав
          </button>
        </div>
        <p
          v-if="message"
          class="studio-flow-message"
          role="status"
        >
          {{ message }}
        </p>
      </section>

      <aside
        id="checkout-summary"
        class="studio-flow-card studio-checkout-summary"
        aria-labelledby="checkout-summary-title"
        tabindex="-1"
      >
        <p class="studio-checkout-term">
          <UIcon :name="demo ? 'i-lucide-flask-conical' : 'i-lucide-calendar-days'" />
          {{ demo ? 'Демонстрация · без списаний' : 'Доступ на ' + subscriptionDays + ' дней' }}
        </p>
        <h2 id="checkout-summary-title">
          Твоя подписка
        </h2>
        <ul v-if="selectedSubjects.length">
          <li
            v-for="subject in selectedSubjects"
            :key="subject.slug"
          >
            <span>{{ subject.title }}</span>
            <span v-if="unitPrice !== null">{{ formatKzt(unitPrice) }}</span>
          </li>
        </ul>
        <p
          v-else
          class="studio-checkout-empty"
        >
          Выбери хотя бы один предмет.
        </p>
        <div
          v-if="access?.publicDemo || total !== null"
          class="studio-checkout-total"
          aria-live="polite"
        >
          <span>Итого</span>
          <strong>{{ formatKzt(access?.publicDemo ? 0 : order?.amount ?? total ?? 0) }}</strong>
        </div>

        <button
          v-if="access?.publicDemo && step === 1"
          type="button"
          class="studio-flow-button studio-flow-primary"
          :disabled="!interactive || !selected.length"
          @click="showGuestStep(2)"
        >
          Продолжить <UIcon name="i-lucide-arrow-right" />
        </button>
        <template v-if="!access?.publicDemo && !order">
          <button
            v-if="access?.account && access.billingEnabled"
            type="button"
            class="studio-flow-button studio-flow-primary"
            :disabled="!interactive || busy || !selected.length"
            @click="createOrder"
          >
            {{ busy ? 'Создаём заказ…' : 'Оформить подписку' }} <UIcon name="i-lucide-arrow-right" />
          </button>
          <template v-else-if="!access?.account && access?.accountEnabled">
            <NuxtLink
              :to="{ path: '/register', query: { returnTo: redirect } }"
              class="studio-flow-button studio-flow-primary"
            >Создать аккаунт <UIcon name="i-lucide-arrow-right" /></NuxtLink>
            <NuxtLink
              :to="{ path: '/login', query: { returnTo: redirect } }"
              class="studio-flow-button studio-flow-secondary"
            >Войти</NuxtLink>
          </template>
          <p
            v-else-if="!access?.previewEnabled || access.account"
            class="studio-checkout-empty"
          >
            Приём платежей пока не подключён.
          </p>
          <button
            v-if="access?.previewEnabled && !access.account"
            type="button"
            class="studio-flow-button"
            :class="access.accountEnabled ? 'studio-flow-secondary' : 'studio-flow-primary'"
            :disabled="!interactive || busy"
            @click="startPreview"
          >
            {{ busy ? 'Открываем демо…' : 'Попробовать в демо' }}
          </button>
          <NuxtLink
            v-if="access?.previewEnabled && !access.account"
            :to="{ path: '/register', query: { demo: '1', returnTo: redirect } }"
            class="studio-flow-button studio-flow-secondary"
          >Создать демо-аккаунт <UIcon name="i-lucide-arrow-up-right" /></NuxtLink>
          <p
            v-if="message"
            class="studio-flow-message"
            role="status"
          >
            {{ message }}
          </p>
        </template>
      </aside>
    </div>
  </div>
</template>
