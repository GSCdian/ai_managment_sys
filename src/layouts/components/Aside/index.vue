<!-- Aside 侧边栏 -->
<script setup lang="ts">
import type { ConversationItem } from 'vue-element-plus-x/types/Conversations';
import type { ChatSessionVo } from '@/api/session/types';
import { useRoute, useRouter } from 'vue-router';
import { get_session } from '@/api';
import logo from '@/assets/images/logo.png';
import Collapse from '@/layouts/components/Header/components/Collapse.vue';
import { useDesignStore } from '@/stores';
import { useSessionStore } from '@/stores/modules/session';

const route = useRoute();
const router = useRouter();
const designStore = useDesignStore();
const sessionStore = useSessionStore();

const sessionId = computed(() => route.params?.id);
const conversationsList = computed(() => sessionStore.sessionList);
const loadMoreLoading = computed(() => sessionStore.isLoadingMore);
const active = ref<string | undefined>();

const searchKeyword = computed({
  get: () => sessionStore.searchKeyword,
  set: (val) => {
    handleSearch(val);
  },
});

// 搜索防抖定时器
let searchTimer: ReturnType<typeof setTimeout> | null = null;

// 搜索处理函数（带防抖）
function handleSearch(keyword: string) {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    if (keyword.trim()) {
      sessionStore.searchSessions(keyword.trim());
    }
    else {
      sessionStore.clearSearch();
    }
  }, 300);
}

// 清除搜索
function handleClearSearch() {
  sessionStore.clearSearch();
}

onMounted(async () => {
  // 获取会话列表
  console.log('[Aside.onMounted] 开始获取会话列表');
  await sessionStore.requestSessionList();
  console.log('[Aside.onMounted] 获取会话列表完成，conversationsList.length:', conversationsList.value.length);
  console.log('[Aside.onMounted] conversationsList:', conversationsList.value);

  // 高亮最新会话
  if (conversationsList.value.length > 0 && sessionId.value) {
    console.log('[Aside.onMounted] 获取当前选中会话，sessionId:', sessionId.value);
    const currentSessionRes = await get_session(`${sessionId.value}`);
    // 通过 ID 查询详情，设置当前会话 (因为有分页)
    sessionStore.setCurrentSession(currentSessionRes.data);
  }
});

watch(
  () => sessionStore.currentSession,
  (newValue) => {
    active.value = newValue ? `${newValue.id}` : undefined;
  },
);

// 创建会话
function handleCreatChat() {
  // 创建会话, 跳转到默认聊天
  sessionStore.createSessionBtn();
}

// 切换会话
function handleChange(item: ConversationItem<ChatSessionVo>) {
  sessionStore.setCurrentSession(item);
  router.replace({
    name: 'chatWithId',
    params: {
      id: item.id,
    },
  });
}

// 处理组件触发的加载更多事件
async function handleLoadMore() {
  if (!sessionStore.hasMore)
    return; // 无更多数据时不加载
  await sessionStore.loadMoreSessions();
}

// 右键菜单
function handleMenuCommand(command: string, item: ConversationItem<ChatSessionVo>) {
  switch (command) {
    case 'delete':
      ElMessageBox.confirm('删除后，聊天记录将不可恢复。', '确定删除对话？', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger',
        cancelButtonClass: 'el-button--info',
        roundButton: true,
        autofocus: false,
      })
        .then(async () => {
          // 删除会话
          await sessionStore.deleteSessions([item.id!]);

          // 检查删除的是否为当前选中会话，若是则返回默认页
          nextTick(() => {
            if (item.id === active.value) {
              // 如果删除当前会话，返回到默认页面
              sessionStore.createSessionBtn();
            }
          });
        })
        .catch(() => {
          // 取消删除
        });
      break;
    case 'rename':
      ElMessageBox.prompt('', '编辑对话名称', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputErrorMessage: '请输入对话名称',
        confirmButtonClass: 'el-button--primary',
        cancelButtonClass: 'el-button--info',
        roundButton: true,
        inputValue: item.sessionTitle, // 设置默认值
        autofocus: false,
        inputValidator: (value) => {
          if (!value) {
            return false;
          }
          return true;
        },
      }).then(({ value }) => {
        sessionStore
          .updateSession({
            id: item.id!,
            sessionTitle: value,
            sessionContent: item.sessionContent,
          })
          .then(() => {
            ElMessage({
              type: 'success',
              message: '修改成功',
            });
            nextTick(() => {
              // 如果是当前会话，则更新当前选中会话信息
              if (sessionStore.currentSession?.id === item.id) {
                sessionStore.setCurrentSession({
                  ...item,
                  sessionTitle: value,
                });
              }
            });
          });
      });
      break;
    default:
      break;
  }
}
</script>

<template>
  <div
    class="aside-container"
    :class="{
      'aside-container-suspended': designStore.isSafeAreaHover,
      'aside-container-collapse': designStore.isCollapse,
      // 折叠且未激活悬停时添加 no-delay 类
      'no-delay': designStore.isCollapse && !designStore.hasActivatedHover,
    }"
  >
    <div class="aside-wrapper">
      <div v-if="!designStore.isCollapse" class="aside-header">
        <div class="flex items-center gap-8px hover:cursor-pointer" @click="handleCreatChat">
          <el-image :src="logo" alt="logo" fit="cover" class="logo-img" />
          <span class="logo-text max-w-150px text-overflow">RuoYi-AI</span>
        </div>
        <Collapse class="ml-auto" />
      </div>

      <!--
        侧边栏布局（flex column）：
          顶部 Logo
          ↓
          搜索框
          ↓ 分割线
          对话列表（flex: 1, overflow-y: auto — 可滚动）
          ↓
          知识库管理（flex-shrink: 0 — 固定在底部）
      -->
      <div class="aside-body">
        <!-- 搜索框 -->
        <div class="search-wrapper">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索对话"
            clearable
            class="search-input"
            @clear="handleClearSearch"
          >
            <template #prefix>
              <el-icon>
                <Search />
              </el-icon>
            </template>
          </el-input>
        </div>

        <!-- 分割线 -->
        <div class="divider" />

        <div class="aside-content">
          <div v-if="conversationsList.length > 0" class="conversations-wrap">
            <Conversations
              v-model:active="active"
              :items="conversationsList"
              :label-max-width="200"
              :show-tooltip="true"
              :tooltip-offset="60"
              show-built-in-menu
              groupable
              row-key="id"
              label-key="sessionTitle"
              tooltip-placement="right"
              :load-more="handleLoadMore"
              :load-more-loading="loadMoreLoading"
              :items-style="{
                marginLeft: '8px',
                userSelect: 'none',
                borderRadius: '10px',
                padding: '8px 12px',
              }"
              :items-active-style="{
                backgroundColor: '#fff',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                color: 'rgba(0, 0, 0, 0.85)',
              }"
              :items-hover-style="{
                backgroundColor: 'rgba(0, 0, 0, 0.04)',
              }"
              @menu-command="handleMenuCommand"
              @change="handleChange"
            />
          </div>

          <el-empty v-else class="h-full flex-center" description="暂无对话记录" />
        </div>

        <!-- 知识库入口 - 固定在底部 -->
        <div class="nav-section">
          <router-link
            to="/knowledge"
            class="nav-item"
            :class="{ active: route.path === '/knowledge' }"
          >
            <el-icon size="18">
              <Document />
            </el-icon>
            <span>知识库管理</span>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
// 基础样式
.aside-container {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 11;
  width: var(--sidebar-default-width);
  height: 100%;
  pointer-events: auto;
  background-color: var(--sidebar-background-color);
  border-right: 0.5px solid var(--s-color-border-tertiary, rgb(0 0 0 / 8%));
  .aside-wrapper {
    display: flex;
    flex-direction: column;
    height: 100%;

    // 侧边栏头部样式
    .aside-header {
      display: flex;
      align-items: center;
      height: 36px;
      margin: 10px 12px 0;
      .logo-img {
        box-sizing: border-box;
        width: 36px;
        height: 36px;
        padding: 4px;
        overflow: hidden;
        background-color: #ffffff;
        border-radius: 50%;
        img {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
        }
      }
      .logo-text {
        font-size: 16px;
        font-weight: 700;
        color: rgb(0 0 0 / 85%);
        transform: skewX(-2deg);
      }
    }

    /**
     * 侧边栏主体（flex column）
     *   flex: 1            — 填满 header 剩余高度
     *   min-height: 0      — 关键：允许 flex 子项收缩，防止溢出
     */
    .aside-body {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;

      /**
       * 知识库入口 — 固定在侧边栏底部
       *   flex-shrink: 0    — 不参与收缩，始终完整展示
       *   border-top        — 与对话区域视觉分隔
       *   选中态：白字蓝底 + 阴影，醒目
       */
      .nav-section {
        flex-shrink: 0;
        padding: 8px 12px 12px;
        border-top: 1px solid rgb(0 0 0 / 6%);

        .nav-item {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 12px 16px;
          cursor: pointer;
          user-select: none;
          font-size: 15px;
          font-weight: 600;
          color: rgb(0 0 0 / 65%);
          text-decoration: none;
          border-radius: 10px;
          transition: all 0.2s ease;

          &:hover {
            background-color: rgb(0 0 0 / 5%);
            color: rgb(0 0 0 / 85%);
            text-decoration: none;
          }

          &.active {
            color: #fff;
            background-color: var(--el-color-primary, #409eff);
            box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
          }
        }
      }

      // 搜索框样式
      .search-wrapper {
        padding: 16px 12px 12px;
        .search-input {
          :deep(.el-input__wrapper) {
            padding: 8px 12px;
            background-color: rgb(0 0 0 / 4%);
            border-radius: 10px;
            box-shadow: none;
            transition: all 0.2s ease;
            &:hover {
              background-color: rgb(0 0 0 / 6%);
            }
            &.is-focus {
              background-color: #ffffff;
              box-shadow: 0 0 0 1px rgb(0 87 255 / 20%);
            }
          }
          :deep(.el-input__inner) {
            font-size: 14px;
            color: rgb(0 0 0 / 85%);
            &::placeholder {
              color: rgb(0 0 0 / 45%);
            }
          }
          :deep(.el-input__prefix) {
            color: rgb(0 0 0 / 45%);
          }
        }
      }

      // 分割线
      .divider {
        height: 1px;
        margin: 12px;
        background-color: rgb(0 0 0 / 6%);
      }
      /**
       * 对话列表容器
       *   flex: 1 + overflow-y: auto → 内容超长时在此层滚动
       */
      .aside-content {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-height: 0;
        overflow-y: auto;

        .conversations-wrap {
          flex: 1;
          min-height: 0;
          .label {
            display: flex;
            align-items: center;
            height: 100%;
          }
        }
      }
    }
  }
}

// 折叠样式
.aside-container-collapse {
  position: absolute;
  top: 54px;
  z-index: 22;
  height: auto;
  max-height: calc(100% - 110px);
  padding-bottom: 12px;
  overflow: hidden;

  /* 禁用悬停事件 */
  pointer-events: none;
  border: 1px solid rgb(0 0 0 / 8%);
  border-radius: 15px;
  box-shadow:
    0 10px 20px 0 rgb(0 0 0 / 10%),
    0 0 1px 0 rgb(0 0 0 / 15%);
  opacity: 0;

  // 向左偏移一个宽度
  transform: translateX(-100%);
  transition: opacity 0.3s ease 0.3s, transform 0.3s ease 0.3s;

  /* 新增：未激活悬停时覆盖延迟 */
  &.no-delay {
    transition-delay: 0s, 0s;
  }
}

// 悬停样式
.aside-container-collapse:hover,
.aside-container-collapse.aside-container-suspended {
  height: auto;
  max-height: calc(100% - 110px);
  padding-bottom: 12px;
  overflow: hidden;
  pointer-events: auto;
  border: 1px solid rgb(0 0 0 / 8%);
  border-radius: 15px;
  box-shadow:
    0 10px 20px 0 rgb(0 0 0 / 10%),
    0 0 1px 0 rgb(0 0 0 / 15%);

  // 直接在这里写悬停时的样式（与 aside-container-suspended 一致）
  opacity: 1;

  // 过渡动画沿用原有设置
  transform: translateX(15px);
  transition: opacity 0.3s ease 0s, transform 0.3s ease 0s;

  // 会话列表-悬停样式
  .conversations-wrap {
    max-height: calc(100vh - 210px);
    overflow-y: auto;
  }
}

// 样式穿透
:deep() {
  // 会话列表背景色
  .conversations-list {
    background-color: transparent !important;
  }

  // 群组标题样式 和 侧边栏菜单背景色一致
  .conversation-group-title {
    padding-left: 12px !important;
    font-weight: 700 !important;
    color: rgb(0 0 0 / 85%) !important;
    background-color: var(--sidebar-background-color) !important;
  }
}
</style>
