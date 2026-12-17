<template>
  <span class="femo-app-logo">
    <UIcon
      name="i-lucide-shapes"
      class="femo-app-logo-icon"
    />
    <span>FEMO</span>
  </span>
</template>

<style scoped>
.femo-app-logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--femo-logo-text, #10233f);
  font-size: 18px;
  font-weight: 900;
  line-height: 28px;
  letter-spacing: -.025em;
}

.femo-app-logo-icon {
  flex: none;
  width: 24px;
  height: 24px;
  color: #f25536;
}
</style>
