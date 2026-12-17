<script setup lang="ts">
const { assessments } = useFemoAccess()
const olympiad = computed(() => assessments.value.find(entry => entry.id === 'olympiad'))
useSeoMeta({ title: 'Олимпиады' })
</script>

<template>
  <AssessmentRunner
    v-if="olympiad"
    :assessment="olympiad"
  />
</template>
