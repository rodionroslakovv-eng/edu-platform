<script setup lang="ts">
defineProps<{ name: string }>()
</script>

<template>
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 240 240"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <use :href="'/images/subject-sketches.svg#' + name" />
  </svg>
</template>
