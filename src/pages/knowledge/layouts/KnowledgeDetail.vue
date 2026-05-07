<script setup lang="ts">
/**
 * 知识库详情视图
 * 文件上传（多文件）、下载、删除
 */
import type { KnowledgeAttachVo, KnowledgeInfoVo } from '@/api/knowledge/types';
import { useKnowledgeStore, useUserStore } from '@/stores';

const props = defineProps<{ knowledge: KnowledgeInfoVo | null }>();
const emit = defineEmits<{ back: [] }>();

const knowledgeStore = useKnowledgeStore();
const userStore = useUserStore();

// ========== 上传状态 ==========
const uploadLoading = ref(false);
const uploadingCount = ref(0);
const uploadedCount = ref(0);

const attachList = computed(() => knowledgeStore.attachList);

// ========== 格式化 ==========
function formatSize(bytes?: number): string {
  if (!bytes)
    return '-';
  if (bytes < 1024)
    return `${bytes} B`;
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function statusText(status?: number): string {
  return status === 1 ? '已解析' : '未解析';
}

// ========== 上传 ==========
async function handleUpload(options: { file: File; onSuccess: (res: any) => void; onError: (err: any) => void }) {
  const { file, onSuccess, onError } = options;
  const form = new FormData();
  form.append('file', file);
  form.append('knowledgeId', String(props.knowledge?.id));
  form.append('autoParse', 'false');

  uploadingCount.value++;
  uploadLoading.value = true;
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/system/attach/upload`, {
      method: 'POST',
      body: form,
      headers: { Authorization: `Bearer ${userStore.token}`, ClientID: import.meta.env.VITE_CLIENT_ID },
    });
    const data = await res.json();
    if (data.code === 200) {
      uploadedCount.value++;
      onSuccess(data);
    }
    else {
      ElMessage.error(`${file.name}: ${data.msg || '上传失败'}`);
      onError(new Error(data.msg));
    }
  }
  catch (e: any) {
    ElMessage.error(`${file.name}: 上传失败`);
    onError(e);
  }
  finally {
    uploadingCount.value--;
    if (uploadingCount.value === 0) {
      uploadLoading.value = false;
      ElMessage.success(`上传完成，共 ${uploadedCount.value} 个文件`);
      uploadedCount.value = 0;
      knowledgeStore.fetchAttachList(props.knowledge?.id as number);
    }
  }
}

// ========== 附件操作 ==========
function handleDeleteAttach(item: KnowledgeAttachVo) {
  ElMessageBox.confirm(`确定删除「${item.name}」？`, '删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await knowledgeStore.removeAttach([item.id!]);
      await knowledgeStore.fetchAttachList(props.knowledge?.id as number);
      ElMessage.success('删除成功');
    })
    .catch(() => {});
}
async function handleReparse(item: KnowledgeAttachVo) {
  await knowledgeStore.reparseAttach(item.id!);
  ElMessage.success('已提交解析');
}

async function handleDownload(item: KnowledgeAttachVo) {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/system/attach/download/${item.id}`, {
      headers: { Authorization: `Bearer ${userStore.token}`, ClientID: import.meta.env.VITE_CLIENT_ID },
    });
    if (!res.ok)
      throw new Error('下载失败');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = item.name || 'file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
  catch {
    ElMessage.error('下载失败');
  }
}
</script>

<template>
  <div class="knowledge-detail">
    <div class="page-header">
      <div class="flex items-center gap-12px">
        <el-button text @click="emit('back')">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <h2 class="page-title">
          {{ knowledge?.name }}
        </h2>
      </div>
    </div>

    <div class="detail-body">
      <div v-if="knowledge?.description" class="detail-desc">
        {{ knowledge.description }}
      </div>

      <!-- 上传区 -->
      <div class="upload-section">
        <el-upload drag multiple :auto-upload="true" :http-request="handleUpload" accept=".txt,.md,.pdf,.doc,.docx,.csv,.json,.xls,.xlsx,.ppt,.pptx">
          <div v-loading="uploadLoading" class="upload-placeholder">
            <el-icon :size="40" class="upload-icon">
              <UploadFilled />
            </el-icon>
            <div class="upload-text">
              点击或拖拽文件到此处上传（支持多选）
            </div>
            <div class="upload-hint">
              支持 TXT、MD、PDF、Word、Excel、CSV、JSON 等格式
            </div>
          </div>
        </el-upload>
      </div>

      <!-- 文件列表 -->
      <div class="attach-section">
        <h3 class="section-title">
          文档列表（{{ attachList.length }}）
        </h3>
        <div v-if="attachList.length > 0" class="attach-list">
          <div v-for="item in attachList" :key="item.id" class="attach-item">
            <div class="attach-info">
              <el-icon class="attach-file-icon">
                <Document />
              </el-icon>
              <span class="attach-name">{{ item.name }}</span>
              <el-tag :type="item.status === 1 ? 'success' : 'info'" size="small">
                {{ statusText(item.status) }}
              </el-tag>
              <span class="attach-size">{{ formatSize(item.size) }}</span>
            </div>
            <div class="attach-actions">
              <el-button text size="small" @click="handleDownload(item)">
                下载
              </el-button>
              <el-button v-if="item.status !== 1" text size="small" type="primary" @click="handleReparse(item)">
                解析
              </el-button>
              <el-button text size="small" type="danger" @click="handleDeleteAttach(item)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无文档，请上传" :image-size="80" />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.knowledge-detail {
  height: 100%;
  overflow-y: auto;
}

.page-header {
  margin-bottom: 20px;
  .page-title { margin: 0; font-size: 20px; font-weight: 600; color: rgb(0 0 0 / 85%); }
}

.detail-body { max-width: 800px; margin: 0 auto; }
.detail-desc { padding: 16px; margin-bottom: 24px; font-size: 14px; color: rgb(0 0 0 / 65%); background: #fff; border-radius: 10px; }

.upload-section {
  margin-bottom: 24px;
  :deep(.el-upload) { width: 100%; }
  :deep(.el-upload-dragger) { width: 100%; padding: 32px 16px; background: #fff; border: 2px dashed rgb(0 0 0 / 10%); border-radius: 12px;
    &:hover { border-color: var(--el-color-primary, #409eff); }
  }
}

.upload-placeholder {
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  .upload-icon { color: rgb(0 0 0 / 25%); }
  .upload-text { font-size: 14px; color: rgb(0 0 0 / 65%); }
  .upload-hint { font-size: 12px; color: rgb(0 0 0 / 35%); }
}

.attach-section .section-title { margin: 0 0 12px; font-size: 15px; font-weight: 600; color: rgb(0 0 0 / 85%); }
.attach-list { display: flex; flex-direction: column; gap: 8px; }

.attach-item {
  display: flex; align-items: center; justify-content: space-between; padding: 12px 16px;
  background: #fff; border: 1px solid rgb(0 0 0 / 6%); border-radius: 10px; transition: border-color 0.2s;
  &:hover { border-color: rgb(0 0 0 / 12%); }
}

.attach-info {
  display: flex; align-items: center; gap: 10px; min-width: 0;
  .attach-file-icon { flex-shrink: 0; color: var(--el-color-primary, #409eff); }
  .attach-name { font-size: 14px; color: rgb(0 0 0 / 85%); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .attach-size { font-size: 12px; color: rgb(0 0 0 / 35%); white-space: nowrap; }
}
.attach-actions { display: flex; gap: 4px; flex-shrink: 0; }
</style>
