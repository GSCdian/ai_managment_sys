import type { KnowledgeAttachVo, KnowledgeInfoVo } from '@/api/knowledge/types';
import { defineStore } from 'pinia';
import {
  addKnowledge,
  deleteAttach,
  deleteKnowledge,
  getAttachList,
  getKnowledgeList,
  parseAttach,
  updateKnowledge,
} from '@/api/knowledge';

export const useKnowledgeStore = defineStore('knowledge', () => {
  // 知识库列表
  const knowledgeList = ref<KnowledgeInfoVo[]>([]);
  // 当前选中的知识库
  const currentKnowledge = ref<KnowledgeInfoVo | null>(null);
  // 附件列表
  const attachList = ref<KnowledgeAttachVo[]>([]);
  // 加载状态
  const loading = ref(false);

  // 获取知识库列表
  async function fetchKnowledgeList(params?: { name?: string; pageNum?: number; pageSize?: number }) {
    loading.value = true;
    try {
      const res = await getKnowledgeList(params);
      if (res.rows) {
        knowledgeList.value = res.rows;
      }
    }
    finally {
      loading.value = false;
    }
  }

  // 创建知识库
  async function createKnowledge(data: { name: string; description?: string }) {
    await addKnowledge({
      name: data.name,
      description: data.description,
    });
    await fetchKnowledgeList();
  }

  // 更新知识库
  async function editKnowledge(id: number, data: { name?: string; description?: string }) {
    await updateKnowledge({
      id,
      name: data.name!,
      description: data.description,
    });
    await fetchKnowledgeList();
    // 如果当前选中的是被编辑的知识库，同步更新
    if (currentKnowledge.value?.id === id) {
      currentKnowledge.value = {
        ...currentKnowledge.value,
        ...data,
      };
    }
  }

  // 删除知识库
  async function removeKnowledge(ids: number[]) {
    await deleteKnowledge(ids);
    if (currentKnowledge.value && ids.includes(currentKnowledge.value.id!)) {
      currentKnowledge.value = null;
    }
    await fetchKnowledgeList();
  }

  // 获取附件列表
  async function fetchAttachList(knowledgeId: number) {
    const res = await getAttachList({ knowledgeId, pageNum: 1, pageSize: 100 });
    if (res.rows) {
      attachList.value = res.rows;
    }
  }

  // 设置当前知识库
  function setCurrentKnowledge(knowledge: KnowledgeInfoVo | null) {
    currentKnowledge.value = knowledge;
    if (knowledge?.id) {
      fetchAttachList(knowledge.id);
    }
    else {
      attachList.value = [];
    }
  }

  // 删除附件
  async function removeAttach(ids: number[]) {
    await deleteAttach(ids);
  }

  // 重新解析附件
  async function reparseAttach(id: number) {
    await parseAttach(id);
  }

  return {
    knowledgeList,
    currentKnowledge,
    attachList,
    loading,
    fetchKnowledgeList,
    createKnowledge,
    editKnowledge,
    removeKnowledge,
    fetchAttachList,
    setCurrentKnowledge,
    removeAttach,
    reparseAttach,
  };
});
