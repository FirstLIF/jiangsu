import { TreeNode } from '@/utils/base';
import CsvTableBase from '@/utils/baseDanfo';
import { generateDateRange, generateTimes, sleep, Step } from '@/utils/common';
import { sendToStorage } from '@/utils/constants';
import request from '@/utils/request';
import dayjs from 'dayjs';

class UserLoad extends CsvTableBase {
  get title() {
    return [
      '日期',
      '售电公司名称',
      '售电公司 ID',
      '零售用户名称',
      '零售用户 ID',
      '零售用户类型',
      '管理组织代码',
      '实时电表能量 ID',
    ].concat(generateTimes(Step.QuarterHour));
  }

  get ignore() {
    return [];
  }

  get exception() {
    return [];
  }

  get alias() {
    return [
      ['日期'],
      ['售电公司名称'],
      ['售电公司 ID'],
      ['零售用户名称'],
      ['零售用户 ID'],
      ['零售用户类型'],
      ['管理组织代码'],
      ['实时电表能量 ID'],
    ].concat(generateTimes(Step.QuarterHour).map((item) => [item]));
  }

  protected rows = 1;
  protected cols = 104;

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    super(date, sendToStorage, csvName);
    this.times = generateTimes(Step.QuarterHour);
    this.init();
    this.allData.drop({ columns: ['时刻'], inplace: true });
  }

  async work() {
    const res = await request.get('https://www.jspec.com.cn/px-js-outer-settlespot/outputDetail/querySellerOutPutInfo', {
      params: {
        "marketObjNo": "",
        "pname": "",
        "dataTime": dayjs(this.date).format('YYYY-MM-DD'),
        "pageNo": 1,
        "pageSize": 10
    }
    });
    console.log(res);
  }
}

export default function getData(selectedRange: string[]) {
  return new Promise(async (resolve, reject) => {
    const range = generateDateRange(selectedRange[0], selectedRange[1]);
    await TreeNode.queryNodeList();
    for (let i = 0; i < range.length; i++) {
      const date = range[i];
      const usd = new UserLoad(date, sendToStorage, '用户负荷');
      try {
        const result = await usd.execute();
        if (typeof result !== 'boolean') {
          reject(result);
          break;
        }
        if (i === range.length - 1) {
          resolve(true);
        }
      } catch (error) {
        reject(error);
        break;
      }
      await sleep(1000);
    }
  });
}
