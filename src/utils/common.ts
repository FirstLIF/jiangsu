import { dayjs } from 'element-plus';

let prefix = '江苏电力现货市场数据爬取';

function setPrefix(newPrefix: any) {
  prefix = newPrefix;
}

function formatDate(year: number, month: number, day: number) {
  const yyyy = year.toString();
  const mm = month.toString().padStart(2, '0');
  const dd = day.toString().padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function log_info<T extends any[]>(...args: T) {
  console.log(`「${prefix}」`, ...args);
}

function log_warning<T extends any[]>(...args: T) {
  console.warn(`「${prefix}」`, ...args);
}

function log_error<T extends any[]>(...args: T) {
  console.error(`「${prefix}」`, ...args);
  throw new Error('发现异常，请检查控制台输出');
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sleep_random(l: number, r: number) {
  sleep(Math.random() * (r - l) + l);
}

function getDates(y1: number, m1: number, d1: number, y2: number, m2: number, d2: number) {
  const results = [];
  const currentDate = new Date(Date.UTC(y1, m1 - 1, d1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(y2, m2 - 1, d2, 0, 0, 0, 0));
  while (currentDate <= endDate) {
    results.push(currentDate.toISOString().replace('Z', '+0800'));
    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }
  return results;
}

function getDateBefore(y: number, m: number, d: number, daysBefore: number) {
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - daysBefore);
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

function getTodayDate() {
  return dayjs().format('YYYY-MM-DD');
}

/**
 * 获取接口中数据
 * @param data
 * @param total
 * @param step
 * @returns
 */
function getDataList(data: any, total: number, step: number = 1) {
  const list = data[0];
  const res = [];
  let i = step;
  while (i <= total) {
    res.push(list[`p${i}`]);
    i += step;
  }
  return res;
}

/**
 * 生成开始到结束的所有日期 (按天)
 * @param startDate 开始日期，格式 "YYYY-MM-DD"
 * @param endDate 结束日期，格式 "YYYY-MM-DD"
 * @returns 日期数组 ["YYYY-MM-DD", ...]
 */
function generateDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let current = dayjs(startDate);
  const end = dayjs(endDate);

  while (current.isBefore(end) || current.isSame(end)) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }

  return dates;
}

export enum Step {
  // 每15分钟
  QuarterHour = 15,
  // 每半小时
  HalfHour = 30,
  // 每小时
  Hour = 60,
}

/**
 *
 * @returns
 */
function generateTimes(step: Step = Step.QuarterHour) {
  const times = [];
  for (let hour = 0; hour <= 24; hour++) {
    for (let minute = 0; minute < 60; minute += step) {
      if (hour === 0 && minute === 0) {
        continue;
      }
      if (hour === 24 && minute !== 0) {
        continue;
      }
      const formatHour = hour.toString().padStart(2, '0');
      const formatMinute = minute.toString().padStart(2, '0');
      times.push(formatHour + ':' + formatMinute);
    }
  }
  return times;
}

export const toUnicodeTagged = (str: string) =>
  Array.from(str)
    .map((c) => {
      const code = c.charCodeAt(0);
      return code >= 0x4e00 && code <= 0x9fff ? `[${code.toString(16)}]` : c;
    })
    .join('');

export enum FromParticipant {
  /** 华东 */
  EastChina = '113715891094421506',
}

export enum DateType {
  /** 光伏 */
  Sun = 302,
  /** 风电 */
  Wind = 301,
}

export enum DeviceType {
  /** 江南分区 */
  JiangNan = '3263983829936766977',
  /** 江北分区 */
  JiangBei = '3263983829936766978',
}

export enum ExtType {
  /** 边界信息 */
  DailyAhead = 2,
  /** 出清发布 */
  Disclosure = 4,
}

/**
 * 获取cookie
 * @param name cookie名称
 * @returns cookie值
 */
export function getCookie(name: string): string | null {
  const cookieStr: string = document.cookie;
  const cookies: string[] = cookieStr.split('; ');

  for (const cookie of cookies) {
    const [key, value] = cookie.split('=');
    if (key === name) {
      return decodeURIComponent(value);
    }
  }

  return null;
}

export {
  setPrefix,
  formatDate,
  log_info,
  log_warning,
  log_error,
  sleep,
  sleep_random,
  getDates,
  getDateBefore,
  getTodayDate,
  getDataList,
  generateDateRange,
  generateTimes,
};
