import { TreeNode } from '@/utils/base';
import CsvTableBase from '@/utils/baseDanfo';
import {
  DateType,
  DeviceType,
  ExtType,
  FromParticipant,
  generateDateRange,
  generateTimes,
  getDataList,
  log_error,
  log_info,
  sleep,
  Step,
} from '@/utils/common';
import { sendToStorage } from '@/utils/constants';
import request from '@/utils/request';

class DisclosureInfo extends CsvTableBase {
  get title() {
    return [
      '日期',
      '时刻',
      '短期系统负荷(出清)',
      '华东受电(出清)',
      '江南太阳能统调风光功率(出清)',
      '江南风力统调风光功率(出清)',
      '江北太阳能统调风光功率(出清)',
      '江北风力统调风光功率(出清)',
      '江南燃机固定出力(出清)',
      '江北燃机固定出力(出清)',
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
      ['短期系统负荷(出清)'],
      ['华东受电(出清)'],
      ['江南太阳能统调风光功率(出清)'],
      ['江南风力统调风光功率(出清)'],
      ['江北太阳能统调风光功率(出清)'],
      ['江北风力统调风光功率(出清)'],
      ['江南燃机固定出力(出清)'],
      ['江北燃机固定出力(出清)'],
    ];
  }

  protected rows = 96;
  protected cols = 10;
  protected times: string[] = [];

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    super(date, sendToStorage, csvName);
    this.times = generateTimes(Step.QuarterHour);
    this.init();
  }

  async work() {
    const queryItems = [
      // 短期系统负荷
      {
        url: 'px-spotgoods-province/glbecoParamvalue/getGlbtraLfExtPubBo',
        title: this.title[2],
        data: {},
        currentRoute: TreeNode.getNodeUrl('短期系统负荷预测'),
      },
      // 受电计划
      {
        url: 'px-spotgoods-province/GlbtraTielinescheduleExtPub/getGlbtraTielinescheduleExtPubBo',
        title: this.title[3],
        data: {
          dvId: FromParticipant.EastChina,
          fromParticipant: FromParticipant.EastChina,
        },
        currentRoute: TreeNode.getNodeUrl('受电计划'),
      },
      // 江南太阳能统调风光功率
      {
        url: 'px-spotgoods-province/boundaryConditions/queryMosUnitNewenergyForeExtPubData',
        title: this.title[4],
        data: {
          dataType: DateType.Sun,
          deviceType: DeviceType.JiangNan,
        },
        currentRoute: TreeNode.getNodeUrl('统调风光功率预测'),
      },
      // 江南风力统调风光功率
      {
        url: 'px-spotgoods-province/boundaryConditions/queryMosUnitNewenergyForeExtPubData',
        title: this.title[5],
        data: {
          dataType: DateType.Wind,
          deviceType: DeviceType.JiangNan,
        },
        currentRoute: TreeNode.getNodeUrl('统调风光功率预测'),
      },
      // 江北太阳能统调风光功率
      {
        url: 'px-spotgoods-province/boundaryConditions/queryMosUnitNewenergyForeExtPubData',
        title: this.title[6],
        data: {
          dataType: DateType.Sun,
          deviceType: DeviceType.JiangBei,
        },
        currentRoute: TreeNode.getNodeUrl('统调风光功率预测'),
      },
      // 江北风力统调风光功率
      {
        url: 'px-spotgoods-province/boundaryConditions/queryMosUnitNewenergyForeExtPubData',
        title: this.title[7],
        data: {
          dataType: DateType.Wind,
          deviceType: DeviceType.JiangBei,
        },
        currentRoute: TreeNode.getNodeUrl('统调风光功率预测'),
      },
      // 江南燃机固定出力
      {
        url: 'px-spotgoods-province/boundaryConditions/queryMosUnitFixedPlanSumExtData',
        title: this.title[8],
        data: {
          zoneType: DeviceType.JiangNan,
        },
        currentRoute: TreeNode.getNodeUrl('燃机固定出力总值'),
      },
      // 江北燃机固定出力
      {
        url: 'px-spotgoods-province/boundaryConditions/queryMosUnitFixedPlanSumExtData',
        title: this.title[9],
        data: {
          zoneType: DeviceType.JiangBei,
        },
        currentRoute: TreeNode.getNodeUrl('燃机固定出力总值'),
      },
    ];

    for (let index = 0; index < queryItems.length; index++) {
      const item = queryItems[index];
      log_info(`请求 ${item.title}`);
      const response = await request({
        url: item.url,
        data: { ...item.data, dataTime: this.date },
        method: 'POST',
        headers: {
          currentRoute: item.currentRoute,
        },
      })
        .then((res) => {
          log_info(res);
          if (res.status !== 0) {
            log_error('获取数据失败', res);
          }
          if (res.data && (res.data.length > 0 || Object.keys(res.data).length > 0)) {
            let result = Array(this.rows).fill('');
            switch (item.title) {
              case this.title[2]:
              case this.title[3]:
                result = res.data.map((item: { realTimeMarketEnergy: string }) => {
                  if (!item.realTimeMarketEnergy || item.realTimeMarketEnergy === '数据未发布') {
                    return '';
                  }
                  return item.realTimeMarketEnergy;
                });
                break;
              case this.title[4]:
              case this.title[5]:
              case this.title[6]:
              case this.title[7]:
              case this.title[8]:
              case this.title[9]:
                if (res.data.table && res.data.table.length > 0) {
                  const data = res.data.table.find((item: { extType: number }) => item.extType === ExtType.Disclosure);
                  if (data) {
                    result = getDataList([data], this.rows, 1);
                  } else {
                    result = Array(this.rows).fill('');
                  }
                } else {
                  result = Array(this.rows).fill('');
                }
                break;
            }
            log_info(result);
            this.setColumnWithData(item.title, result);
            return true;
          } else {
            log_error('获取数据失败', res);
          }
        })
        .catch((err) => {
          log_error(err);
        });
      if (!response) {
        // 单个日期，如果有数据出错，就不再生成当前日期的最终结果
        break;
      }
      await sleep(1000);
    }
  }
}

export default function disclosureInfo(selectedRange: string[]) {
  return new Promise(async (resolve, reject) => {
    const range = generateDateRange(selectedRange[0], selectedRange[1]);
    await TreeNode.queryNodeList();
    for (let i = 0; i < range.length; i++) {
      const date = range[i];
      const disclosure = new DisclosureInfo(date, sendToStorage, '事前信息披露出清96分数据');
      try {
        const result = await disclosure.execute();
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
    }
  });
}
