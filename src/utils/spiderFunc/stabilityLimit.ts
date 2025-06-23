import * as pd from 'danfojs';

import { TreeNode } from '@/utils/base';
import CsvTableBase from '@/utils/baseDanfo';
import { generateDateRange, log_error, sleep } from '@/utils/common';
import { sendToStorage } from '@/utils/constants';
import request from '@/utils/request';

class StabilityLimit extends CsvTableBase {
  get title() {
    return ['日期', '时刻', '断面名称', '稳定限额'];
  }

  get ignore() {
    return [];
  }

  get exception() {
    return [];
  }

  get alias() {
    return [['日期'], ['时刻'], ['断面名称'], ['稳定限额']];
  }

  protected rows = 1;
  protected cols = 4;

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    super(date, sendToStorage, csvName);
    this.times = ['01:00'];
    this.init();
  }

  async work() {
    await request({
      url: '/px-spotgoods-province/boundaryConditions/queryMosSectionLimitExtData',
      method: 'post',
      data: {
        dataTime: this.date,
      },
      headers: {
        currentRoute: TreeNode.getNodeUrl('稳定限额'),
      },
    })
      .then((res) => {
        if (res.status !== 0) {
          log_error('获取数据失败', res);
        }
        if (res.data && res.data.length > 0) {
          this.rows = res.data.length;
          this.allData = new pd.DataFrame({
            日期: Array(this.rows).fill(this.date),
            时刻: Array(this.rows).fill('01:00'),
          });
          const sectionName: string[] = [];
          const stabilityLimit: number[] = [];
          res.data.forEach((item: { limit: number; name: string }) => {
            sectionName.push(item.name);
            stabilityLimit.push(item.limit);
          });
          this.setColumnWithData(this.title[2], sectionName);
          this.setColumnWithData(this.title[3], stabilityLimit);
        } else {
          const emptyData = Array(this.rows).fill('');
          this.allData = new pd.DataFrame({
            日期: [''],
            时刻: [''],
          });
          this.setColumnWithData(this.title[2], emptyData);
          this.setColumnWithData(this.title[3], emptyData);
        }
      })
      .catch((err) => {
        log_error(err);
      });
  }
}

export default function stabilityLimit(selectedRange: string[]) {
  return new Promise(async (resolve, reject) => {
    const range = generateDateRange(selectedRange[0], selectedRange[1]);
    await TreeNode.queryNodeList();
    for (let i = 0; i < range.length; i++) {
      const date = range[i];
      const sl = new StabilityLimit(date, sendToStorage, '稳定限额');
      try {
        const result = await sl.execute();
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
