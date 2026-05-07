<script setup lang="ts">
/**
 * 知识库列表视图
 * 搜索、卡片网格、新建/编辑/删除知识库、点入详情
 */
import type { KnowledgeInfoVo } from '@/api/knowledge/types';
import { useKnowledgeStore } from '@/stores';

const emit = defineEmits<{
  enterDetail: [item: KnowledgeInfoVo];
}>();

const knowledgeStore = useKnowledgeStore();

// ========== 搜索 ==========
const searchName = ref('');
function handleSearch() {
  knowledgeStore.fetchKnowledgeList({ name: searchName.value || undefined });
}

// ========== 新建/编辑对话框 ==========
const dialogVisible = ref(false);
const dialogTitle = ref('新建知识库');
const formData = ref({ id: undefined as number | undefined, name: '', description: '' });
const formLoading = ref(false);

function openCreateDialog() {
  dialogTitle.value = '新建知识库';
  formData.value = { id: undefined, name: '', description: '' };
  dialogVisible.value = true;
}
function openEditDialog(item: KnowledgeInfoVo) {
  dialogTitle.value = '编辑知识库';
  formData.value = { id: item.id, name: item.name || '', description: item.description || '' };
  dialogVisible.value = true;
}
async function handleSubmit() {
  if (!formData.value.name.trim()) {
    ElMessage.warning('请输入知识库名称');
    return;
  }
  formLoading.value = true;
  try {
    if (formData.value.id) {
      await knowledgeStore.editKnowledge(formData.value.id, {
        name: formData.value.name,
        description: formData.value.description,
      });
      ElMessage.success('修改成功');
    }
    else {
      await knowledgeStore.createKnowledge({
        name: formData.value.name,
        description: formData.value.description,
      });
      ElMessage.success('创建成功');
    }
    dialogVisible.value = false;
  }
  finally {
    formLoading.value = false;
  }
}

// ========== 删除 ==========
function handleDelete(item: KnowledgeInfoVo) {
  ElMessageBox.confirm(`确定删除知识库「${item.name}」？`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
    confirmButtonClass: 'el-button--danger',
  }).then(async () => {
    await knowledgeStore.removeKnowledge([item.id!]);
    ElMessage.success('删除成功');
  }).catch(() => {});
}

// ========== 响应式数据 ==========
const knowledgeList = computed(() => knowledgeStore.knowledgeList);
const loading = computed(() => knowledgeStore.loading);

onMounted(() => {
  knowledgeStore.fetchKnowledgeList();
});
</script>

<template>
  <div class="knowledge-list">
    <!-- 页面标题栏 -->
    <div class="page-header">
      <h2 class="page-title">
        知识库管理
      </h2>
      <div class="header-right">
        <el-input
          v-model="searchName"
          placeholder="搜索知识库名称"
          clearable
          class="search-input"
          @input="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="openCreateDialog">
          <el-icon><Plus /></el-icon>新建知识库
        </el-button>
      </div>
    </div>

    <!-- 卡片网格 -->
    <div v-loading="loading" class="knowledge-grid">
      <div v-for="item in knowledgeList" :key="item.id" class="knowledge-card" @click="emit('enterDetail', item)">
        <div class="card-header">
          <div class="card-name">
            {{ item.name }}
          </div>
          <div class="card-actions" @click.stop>
            <el-button text size="small" @click="openEditDialog(item)">
              <el-icon><Edit /></el-icon>
            </el-button>
            <el-button text size="small" type="danger" @click="handleDelete(item)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
        </div>
        <div class="card-body">
          <div class="card-desc">
            {{ item.description || '暂无描述' }}
          </div>
        </div>
        <div class="card-footer">
          <span class="card-stat"><el-icon><DocumentCopy /></el-icon>{{ item.documentCount || 0 }} 个文档</span>
          <span class="card-time">{{ item.createTime ? item.createTime.replace('T', ' ').substring(0, 16) : '-' }}</span>
        </div>
      </div>
      <el-empty v-if="!loading && knowledgeList.length === 0" description="暂无知识库，点击上方按钮创建" />
    </div>

    <!-- 新建/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px" :close-on-click-modal="false" destroy-on-close>
      <el-form label-position="top">
        <el-form-item label="知识库名称" required>
          <el-input v-model="formData.name" placeholder="请输入知识库名称" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" placeholder="请输入知识库描述（选填）" :rows="3" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">
          取消
        </el-button>
        <el-button type="primary" :loading="formLoading" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.knowledge-list {
  height: 100%;
  overflow-y: auto;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  gap: 16px;
  flex-wrap: wrap;

  .page-title { margin: 0; font-size: 20px; font-weight: 600; color: rgb(0 0 0 / 85%); flex-shrink: 0; }
  .header-right { display: flex; align-items: center; gap: 12px; }
  .search-input { width: 220px; }
}

.knowledge-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(260px, 90%), 1fr));
  gap: clamp(10px, 2vw, 16px);
  min-height: 200px;
}

.knowledge-card {
  display: flex; flex-direction: column;
  padding: clamp(12px, 3vw, 20px);
  cursor: pointer; background-color: #fff;
  border: 1px solid rgb(0 0 0 / 6%); border-radius: 12px;
  transition: all 0.2s ease;

  &:hover { border-color: var(--el-color-primary, #409eff); box-shadow: 0 4px 12px rgb(0 0 0 / 8%); transform: translateY(-2px); }

  .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .card-actions { display: flex; gap: 4px; flex-shrink: 0; }
  .card-body { flex: 1; margin-bottom: 14px; }
  .card-name { flex: 1; font-size: 15px; font-weight: 600; color: rgb(0 0 0 / 85%); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .card-desc { font-size: 13px; color: rgb(0 0 0 / 45%); display: -webkit-box; overflow: hidden; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

  .card-footer { display: flex; align-items: center; justify-content: space-between; padding-top: 12px; border-top: 1px solid rgb(0 0 0 / 5%); }
  .card-stat { display: flex; align-items: center; gap: 4px; font-size: 12px; color: rgb(0 0 0 / 45%); }
  .card-time { font-size: 12px; color: rgb(0 0 0 / 35%); }
}
</style>
