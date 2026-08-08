<script setup lang="ts">
import { ref } from 'vue'
import { useReportStore } from '@/stores/report'

const store = useReportStore()
const isDragging = ref(false)

function handleFile(file: File) {
  if (!file.name.match(/\.(xlsx|xls)$/i)) {
    store.error = 'Поддерживаются только .xlsx / .xls файлы'
    return
  }
  store.loadFile(file)
}

function onDrop(e: DragEvent) {
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) handleFile(file)
}

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) handleFile(file)
}
</script>

<template>
  <div
    class="upload-zone"
    :class="{ dragging: isDragging }"
    @dragover.prevent="isDragging = true"
    @dragleave.prevent="isDragging = false"
    @drop.prevent="onDrop"
  >
    <input
      type="file"
      accept=".xlsx,.xls"
      class="file-input"
      @change="onInput"
      id="file-input"
    />
    <label for="file-input" class="upload-label">
      <div class="upload-icon">📂</div>
      <div class="upload-text">
        <strong>Перетащите .xlsx файл сюда</strong>
        <span>или нажмите для выбора</span>
      </div>
    </label>
  </div>
  <p v-if="store.error" class="upload-error">⚠️ {{ store.error }}</p>
</template>

<style scoped>
.upload-zone {
  border: 2px dashed #cbd5e1;
  border-radius: 16px;
  padding: 48px 32px;
  text-align: center;
  transition: all 0.2s;
  background: #f8fafc;
  cursor: pointer;
}
.upload-zone.dragging {
  border-color: #6366f1;
  background: #eef2ff;
  transform: scale(1.01);
}
.upload-label {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.file-input {
  display: none;
}
.upload-icon {
  font-size: 3rem;
}
.upload-text strong {
  display: block;
  font-size: 1.1rem;
  color: #1e293b;
}
.upload-text span {
  display: block;
  font-size: 0.9rem;
  color: #94a3b8;
  margin-top: 4px;
}
.upload-error {
  color: #ef4444;
  margin-top: 16px;
  text-align: center;
  font-size: 0.9rem;
}
</style>
