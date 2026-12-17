<script setup lang="ts">
useHead({
  titleTemplate: title => title ? `${title} · FEMO` : 'FEMO — 7 класс',
  htmlAttrs: { lang: 'ru' },
  link: [{ rel: 'icon', type: 'image/svg+xml', href: '/femo.svg?v=app-logo' }]
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
