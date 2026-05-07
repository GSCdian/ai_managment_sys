<!-- 纵向布局作为基础布局 -->
<script setup lang="ts">
import { useSafeArea } from '@/hooks/useSafeArea';
import { useWindowWidthObserver } from '@/hooks/useWindowWidthObserver';
import Aside from '@/layouts/components/Aside/index.vue';
import Header from '@/layouts/components/Header/index.vue';
import Main from '@/layouts/components/Main/index.vue';
import { useDesignStore } from '@/stores';

const designStore = useDesignStore();

const isCollapse = computed(() => designStore.isCollapse);

/* 是否移入了安全区 */
useSafeArea({
  direction: 'left',
  size: 50,
  onChange(isInSafeArea) {
    // 设置悬停为 true
    designStore.isSafeAreaHover = isInSafeArea;
  },
  enabled: isCollapse, // 折叠才开启监听
});

/** 监听窗口大小变化，折叠侧边栏 */
useWindowWidthObserver();
</script>

<template>
  <el-container class="layout-container">
    <el-header class="layout-header">
      <Header />
    </el-header>
    <el-container class="layout-container-main">
      <Aside />
      <el-main class="layout-main">
        <!-- 路由页面 -->
        <Main />
      </el-main>
    </el-container>
  </el-container>
</template>

<style lang="scss" scoped>
.layout-container {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden; /* 根节点裁剪所有溢出，页面级滚动由子节点自行处理 */

  .layout-header {
    padding: 0;
    flex-shrink: 0; /* 不被压缩，保持固定高度 */
  }

  /**
   * 主内容区
   *   height: 100%        — 继承父容器剩余高度
   *   overflow-x: hidden  — 禁用横向滚动（防止 sidebar margin 导致溢出）
   *   min-height: 0       — 允许 flex 收缩，关键：否则内容无法产生纵向滚动
   */
  .layout-main {
    height: 100%;
    padding: 0;
    overflow-x: hidden;
    min-height: 0;
  }

  /**
   * 侧边栏占位容器
   *   margin-left       — 为左侧 sidebar 预留空间
   *   width: calc(...)  — 精确宽度，防止横向溢出
   *   min-width/min-height: 0 — flex 子项收缩关键
   */
  .layout-container-main {
    margin-left: var(--sidebar-left-container-default-width, 0);
    transition: margin-left 0.3s ease;
    min-width: 0;
    min-height: 0;
    width: calc(100% - var(--sidebar-left-container-default-width, 0px));
  }
}

/** 去除菜单右侧边框 */
.el-menu {
  border-right: none;
}
.layout-scrollbar {
  width: 100%;
}
</style>
