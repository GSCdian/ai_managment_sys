<script setup lang="ts">
/**
 * 知识库管理 — 入口组件
 * 仅负责列表←→详情的视图切换，具体逻辑拆分到 layouts/
 *
 * 结构参考 src/pages/chat/index.vue
 */
import type { KnowledgeInfoVo } from '@/api/knowledge/types';
import { useKnowledgeStore } from '@/stores';
import KnowledgeDetail from './layouts/KnowledgeDetail.vue';
import KnowledgeList from './layouts/KnowledgeList.vue';

const knowledgeStore = useKnowledgeStore();

const viewMode = ref<'list' | 'detail'>('list');
const detailItem = ref<KnowledgeInfoVo | null>(null);

function enterDetail(item: KnowledgeInfoVo) {
  detailItem.value = item;
  knowledgeStore.setCurrentKnowledge(item);
  viewMode.value = 'detail';
}
function backToList() {
  viewMode.value = 'list';
  knowledgeStore.setCurrentKnowledge(null);
}
</script>

<template>
  <div class="knowledge-page">
    <KnowledgeList v-if="viewMode === 'list'" @enter-detail="enterDetail" />
    <KnowledgeDetail v-else :knowledge="detailItem" @back="backToList" />
  </div>
</template>

<style lang="scss" scoped>
.knowledge-page {
  width: 100%;
  height: 100%;
  padding: clamp(12px, 3vw, 24px) clamp(12px, 4vw, 32px);
  overflow-x: hidden;
  background-color: var(--sidebar-background-color, #f7f8fa);
  box-sizing: border-box;
}
</style>
