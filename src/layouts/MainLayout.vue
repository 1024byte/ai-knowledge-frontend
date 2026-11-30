<template>
  <div class="main-layout">
    <div class="main-panel">
      <chat-container
        @sources-change="handleSourcesChange"
        @cite-click="handleCiteClick"
      />
    </div>

    <div class="side-panel">
      <rag-references
        ref="ragRef"
        :sources="sources"
        :streaming="sourcesStreaming"
        :uncited="sourcesUncited"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import ChatContainer from '@/components/chat/ChatContainer.vue'
import RagReferences from '@/components/chat/RagReferences.vue'
import type { SourceSegment } from '@/types/chat'

const ragRef = ref<InstanceType<typeof RagReferences> | null>(null)
const sources = ref<SourceSegment[]>([])
const sourcesStreaming = ref(false)
const sourcesUncited = ref(false)

const handleSourcesChange = (payload: {
  sources: SourceSegment[]
  streaming: boolean
  uncited: boolean
}) => {
  sources.value = payload.sources
  sourcesStreaming.value = payload.streaming
  sourcesUncited.value = payload.uncited
}

const handleCiteClick = (payload: { indexes: number[]; sources: SourceSegment[] }) => {
  // 点击哪条回答的角标，右侧面板就切换为那条回答的引用，避免多轮对话之间串位
  sources.value = payload.sources ?? []
  nextTick(() => ragRef.value?.focusCitation(payload.indexes))
}
</script>

<style scoped lang="scss">
.main-layout {
  display: flex;
  height: 100%;
  overflow: hidden;
}

.main-panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.side-panel {
  width: 340px;
  min-width: 340px;
  border-left: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
}
</style>
