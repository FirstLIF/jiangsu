import { TreeNode } from '@/utils/base';
import CsvTableBase from '@/utils/baseDanfo';
import { generateDateRange, generateTimes, log_error, sleep, Step } from '@/utils/common';
import { sendToStorage } from '@/utils/constants';
import request from '@/utils/request';

class UserSideDisclosure extends CsvTableBase {
  get title() {
    return [
      '日期',
      '时刻',
      '日前江南分区价格',
      '日前江北分区价格',
      '日前江南分区节点边际平均价格',
      '日前江北分区节点边际平均价格',
      '实时江南分区价格',
      '实时江北分区价格',
      // '实时江南分区节点边际平均价格',
      // '实时江北分区节点边际平均价格',
    ];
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
      ['时刻'],
      ['日前江南分区价格'],
      ['日前江北分区价格'],
      ['日前江南分区节点边际平均价格'],
      ['日前江北分区节点边际平均价格'],
      ['实时江南分区价格'],
      ['实时江北分区价格'],
      // ['实时江南分区节点边际平均价格'],
      // ['实时江北分区节点边际平均价格'],
    ];
  }

  protected rows = 96;
  protected cols = 8;
  protected times: string[] = [];

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    super(date, sendToStorage, csvName);
    this.times = generateTimes(Step.QuarterHour);
    this.init();
  }

  async work() {
    const queryItems = [
      {
        // 20250621目前能惠和苏美达的用户登录平台后看到的两个菜单名称以及api不一致，先以能惠的为准
        url: '/px-spotgoods-province/dayClearingResult/queryTableXrdOnlyJiesuan',
        data: { dataTime: this.date },
        headers: {
          currentRoute: TreeNode.getNodeUrl('日前出清结果（公开）'),
        },
        prefix: '日前',
      },
      {
        url: '/px-spotgoods-province/curClearingResult/queryTableXrdOnlyJiesuan',
        data: { dataTime: this.date },
        headers: {
          currentRoute: TreeNode.getNodeUrl('实时出清结果（公开）'),
        },
        prefix: '实时',
      },
    ];
    for (let index = 0; index < queryItems.length; index++) {
      const item = queryItems[index];
      const response = await request({
        url: item.url,
        method: 'post',
        data: item.data,
        headers: item.headers,
      })
        .then((res) => {
          if (res.status !== 0) {
            log_error('获取数据失败', res);
          }
          if (res.data && res.data.length > 0) {
            // 江北分区价格
            const northPrice: (number | string)[] = [];
            // 江南分区价格
            const southPrice: (number | string)[] = [];
            // 江南分区节点边际平均价格
            const southJdPrice: (number | string)[] = [];
            // 江北分区节点边际平均价格
            const northJdPrice: (number | string)[] = [];
            res.data.forEach(
              (item: { northPrice: number; southPrice: number; northJdPrice: number; southJdPrice: number }) => {
                northPrice.push(item.northPrice);
                southPrice.push(item.southPrice);
                southJdPrice.push(item.southJdPrice);
                northJdPrice.push(item.northJdPrice);
              }
            );
            this.setColumnWithData(item.prefix + '江南分区价格', southPrice);
            this.setColumnWithData(item.prefix + '江北分区价格', northPrice);
            if (item.prefix === '日前') {
              this.setColumnWithData(item.prefix + '江南分区节点边际平均价格', southJdPrice);
              this.setColumnWithData(item.prefix + '江北分区节点边际平均价格', northJdPrice);
            }
            return true;
          } else {
            const emptyData = Array(this.rows).fill('');
            this.setColumnWithData(item.prefix + '江南分区价格', emptyData);
            this.setColumnWithData(item.prefix + '江北分区价格', emptyData);
            if (item.prefix === '日前') {
              this.setColumnWithData(item.prefix + '江南分区节点边际平均价格', emptyData);
              this.setColumnWithData(item.prefix + '江北分区节点边际平均价格', emptyData);
            }
            return false;
          }
        })
        .catch((err) => {
          log_error(err);
        });
      if (!response) {
        break;
      }
    }
  }
}

export default function userSideDisclosure(selectedRange: string[]) {
  return new Promise(async (resolve, reject) => {
    const range = generateDateRange(selectedRange[0], selectedRange[1]);
    await TreeNode.queryNodeList();
    for (let i = 0; i < range.length; i++) {
      const date = range[i];
      const usd = new UserSideDisclosure(date, sendToStorage, '用户侧出清96分数据');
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
