import axios, { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

import { log_info, sleep } from './common';

export const luminBaseUrl = import.meta.env.VITE_LUMIN_BASE_URL;

// 定义一个接口，用来描述返回的数据类型
interface ApiResponse<T> {
  data: T;
  status: number;
  message?: string;
}

// 创建一个 axios 实例
const request: AxiosInstance = axios.create({
  baseURL: 'https://www.jspec.com.cn', // 你可以根据需要修改成目标 API 地址
  timeout: 10000, // 设置请求超时时间
});

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    if (!config.headers['Content-Type']) config.headers['Content-Type'] = 'application/json';

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const maxRetries = 3;
const delayMs = 1000;
// 响应拦截器
request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<any>>): any => {
    // 根据业务需要对响应进行处理
    if (response.status === 200) {
      return response.data; // 返回数据本身
    } else {
      log_info('请求失败', response);
    }
    return Promise.reject(new Error('响应失败'));
  },
  async (error: AxiosError) => {
    const config = error.config as AxiosRequestConfig & { __retryCount?: number };

    config.__retryCount = config.__retryCount || 0;

    // 提交数据不重试
    const isPostJSElectricityData = config.url?.includes('postJiangSuData');

    const isTimeout = error.code === 'ECONNABORTED' || error.message.includes('timeout');
    const shouldRetry = config.__retryCount < maxRetries && isTimeout && !isPostJSElectricityData;

    if (shouldRetry) {
      config.__retryCount += 1;
      log_info(`Retry attempt ${config.__retryCount} for ${config.url}`);
      await sleep(delayMs);
      return request(config);
    }

    return Promise.reject(error);
  }
);

// 导出封装的实例
export default request;
