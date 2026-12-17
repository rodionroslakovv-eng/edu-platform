<script setup lang="ts">
definePageMeta({ key: route => route.path })
const route = useRoute()
const { assessments } = useFemoAccess()
const assessment = assessments.value.find(test => test.id === route.params.test)
if (!assessment) throw createError({ statusCode: 404, statusMessage: 'Тест не найден', fatal: true })

useSeoMeta({ title: `Тест · ${assessment.title}` })
</script>

<template>
  <AssessmentRunner :assessment="assessment" />
</template>
