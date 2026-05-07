import type { HookFetchPlugin } from 'hook-fetch';
import { ElMessage } from 'element-plus';
import hookFetch from 'hook-fetch';
import { sseTextDecoderPlugin } from 'hook-fetch/plugins';
import router from '@/routers';
import { useUserStore } from '@/stores';

interface BaseResponse {
  code: number;
  data: never;
  msg: string;
  rows: never;
}

export const request = hookFetch.create<BaseResponse, 'data' | 'rows'>({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  plugins: [sseTextDecoderPlugin({ json: true, prefix: 'data:' })],
});

/**
 * JWT 鉴权插件
 *
 * 【修复说明】原先在函数体顶层调用 useUserStore()，在模块加载时就会执行。
 * 但由于 stores → knowledge store → api → request → stores 的循环依赖，
 * 此时 Pinia 还未通过 app.use() 激活，导致 "getActivePinia()" 报错。
 *
 * 修复：将 useUserStore() 调用移到 beforeRequest / afterResponse 回调内部，
 * 这两个回调只在真正发起 HTTP 请求时才执行，此时 App 已挂载，Pinia 已激活。
 */
function jwtPlugin(): HookFetchPlugin<BaseResponse> {
  return {
    name: 'jwt',
    // 请求拦截：自动注入 token 和 ClientID 头
    beforeRequest: async (config) => {
      const userStore = useUserStore(); // 延迟调用，避免模块初始化时 Pinia 未就绪
      config.headers = new Headers(config.headers);
      config.headers.set('authorization', `Bearer ${userStore.token}`);
      config.headers.set('ClientID', import.meta.env.VITE_CLIENT_ID);
      return config;
    },
    // 响应拦截：统一处理 401/403
    afterResponse: async (response) => {
      const userStore = useUserStore(); // 延迟调用
      if (response.result?.code === 200) {
        return response;
      }
      // 403 → 跳转 403 页面
      if (response.result?.code === 403) {
        router.replace({ name: '403' });
        ElMessage.error(response.result?.msg);
        return Promise.reject(response);
      }
      // 401 → 退出登录，弹出登录框
      if (response.result?.code === 401) {
        userStore.logout();
        userStore.openLoginDialog();
      }
      ElMessage.error(response.result?.msg);
      return Promise.reject(response);
    },
  };
}

request.use(jwtPlugin());

export const post = request.post;
export const get = request.get;
export const put = request.put;
export const del = request.delete;
export default request;
