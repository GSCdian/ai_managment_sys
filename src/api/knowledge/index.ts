import type { KnowledgeAttachVo, KnowledgeInfoBo, KnowledgeInfoVo, PageQuery } from './types';
import { del, get, post, put } from '@/utils/request';

// ========== 知识库 CRUD ==========

/** 获取用户知识库列表 */
export function getKnowledgeList(params?: PageQuery & { name?: string }) {
  // 后端路由为 /system/info，非 /knowledge/info
  return get<KnowledgeInfoVo[]>('/system/info/list', params).json();
}

/** 获取知识库详情 */
export function getKnowledgeInfo(id: number) {
  return get<KnowledgeInfoVo>(`/system/info/${id}`).json();
}

/** 新增知识库 */
export function addKnowledge(data: KnowledgeInfoBo) {
  return post('/system/info', data).json();
}

/** 修改知识库 */
export function updateKnowledge(data: KnowledgeInfoBo) {
  return put('/system/info', data).json();
}

/** 删除知识库（逻辑删除，del_flag=1） */
export function deleteKnowledge(ids: number[]) {
  return del(`/system/info/${ids.join(',')}`).json();
}

// ========== 知识库附件 ==========

/** 获取知识库附件列表 */
export function getAttachList(params: { knowledgeId: number } & PageQuery) {
  return get<KnowledgeAttachVo[]>('/system/attach/list', params).json();
}

/** 删除附件（逻辑删除） */
export function deleteAttach(ids: number[]) {
  return del(`/system/attach/${ids.join(',')}`).json();
}

/** 解析附件（触发文本切片+向量化入库） */
export function parseAttach(id: number) {
  return post(`/system/attach/parse/${id}`).json();
}
