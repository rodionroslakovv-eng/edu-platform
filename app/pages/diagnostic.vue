<script setup lang="ts">
const { assessments } = useFemoAccess()
const diagnostic = computed(() => assessments.value.find(entry => entry.id === 'diagnostic'))
useSeoMeta({ title: 'Входная диагностика' })
</script>

<template>
  <AssessmentRunner
    v-if="diagnostic"
    :assessment="diagnostic"
  />
</template>
