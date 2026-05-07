/**
 * 知识库视图对象 knowledge_info
 */
export interface KnowledgeInfoVo {
  /** 主键 */
  id?: number;
  /** 用户ID */
  userId?: number;
  /** 知识库名称 */
  name?: string;
  /** 是否公开（0 否 1是） */
  share?: number;
  /** 知识库描述 */
  description?: string;
  /** 知识分隔符 */
  separator?: string;
  /** 重叠字符数 */
  overlapChar?: number;
  /** 检索条数 */
  retrieveLimit?: number;
  /** 相似度阈值 */
  similarityThreshold?: number;
  /** 文本块大小 */
  textBlockSize?: number;
  /** 向量库 */
  vectorModel?: string;
  /** 向量模型 */
  embeddingModel?: string;
  /** 是否启用重排序 */
  enableRerank?: number;
  /** 重排序模型 */
  rerankModel?: string;
  /** 重排序返回数量 */
  rerankTopN?: number;
  /** 重排序分数阈值 */
  rerankScoreThreshold?: number;
  /** 是否启用混合检索 */
  enableHybrid?: number;
  /** 混合检索权重 */
  hybridAlpha?: number;
  /** 文档数量 */
  documentCount?: number;
  /** 备注 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
}

/**
 * 知识库附件视图对象
 */
export interface KnowledgeAttachVo {
  /** 主键 */
  id?: number;
  /** 知识库ID */
  knowledgeId?: number;
  /** 文件名称 */
  name?: string;
  /** 文件类型（后缀） */
  type?: string;
  /** 文件大小（字节） */
  size?: number;
  /** 文件存储路径 */
  path?: string;
  /** 分片状态（0未解析 1已解析） */
  status?: number;
  /** 创建时间 */
  createTime?: string;
}

/**
 * 知识库业务对象（新增/编辑）
 */
export interface KnowledgeInfoBo {
  /** 主键（编辑时必填） */
  id?: number;
  /** 知识库名称 */
  name: string;
  /** 是否公开 */
  share?: number;
  /** 知识库描述 */
  description?: string;
}

/**
 * 分页查询参数
 */
export interface PageQuery {
  /** 当前页 */
  pageNum?: number;
  /** 每页条数 */
  pageSize?: number;
}

/**
 * 分页响应
 */
export interface TableDataInfo<T> {
  /** 总条数 */
  total: number;
  /** 数据列表 */
  rows: T[];
  /** 状态码 */
  code: number;
  /** 消息 */
  msg: string;
}

/**
 * 通用响应
 */
export interface R<T> {
  code: number;
  data: T;
  msg: string;
}
