import { TreeNode } from '@/utils/base';
import CsvTableBase from '@/utils/baseDanfo';
import { generateDateRange, log_error, log_info, sleep } from '@/utils/common';
import { sendToStorage } from '@/utils/constants';
import request from '@/utils/request';

class SpotUnitCapacityInfo extends CsvTableBase {
  get title() {
    return ['日期', '时刻', '现货机组总容量', '现货机组在运容量', '现货机组停机容量'];
  }

  get ignore() {
    return [];
  }

  get exception() {
    return [];
  }

  get alias() {
    return [['日期'], ['时刻'], ['现货机组总容量'], ['现货机组在运容量'], ['现货机组停机容量']];
  }

  protected rows = 1;
  protected cols = 5;

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    super(date, sendToStorage, csvName);
    this.times = ['01:00'];
    this.init();
  }

  async work() {
    const currentRoute = TreeNode.getNodeUrl('现货机组开停容量信息');
    await request({
      url: '/px-spotgoods-province/mosUnitNormalCapSumExt/selectInfo',
      method: 'post',
      data: {
        dataTime: this.date,
      },
      headers: {
        currentRoute,
      },
    })
      .then((res) => {
        log_info(res);
        if (res.status !== 0) {
          log_error('获取数据失败', res);
        }
        if (res.data && Object.keys(res.data).length > 0) {
          this.setColumnWithData(this.title[2], [res.data.totalCap]);
          this.setColumnWithData(this.title[3], [res.data.startCap]);
          this.setColumnWithData(this.title[4], [res.data.stopCap]);
        } else {
          this.setColumnWithData(this.title[2], ['']);
          this.setColumnWithData(this.title[3], ['']);
          this.setColumnWithData(this.title[4], ['']);
        }
      })
      .catch((err) => {
        log_error(err);
      });
  }
}

export default function spotUnitCapacityInfo(selectedRange: string[]) {
  return new Promise(async (resolve, reject) => {
    const range = generateDateRange(selectedRange[0], selectedRange[1]);
    await TreeNode.queryNodeList();
    for (let i = 0; i < range.length; i++) {
      const date = range[i];
      const suci = new SpotUnitCapacityInfo(date, sendToStorage, '现货机组开停容量');
      try {
        const result = await suci.execute();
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
