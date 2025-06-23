import * as pd from 'danfojs';
import { dayjs } from 'element-plus';

import { TreeNode } from '@/utils/base';
import CsvTableBase from '@/utils/baseDanfo';
import { generateDateRange, log_error, log_info, sleep } from '@/utils/common';
import { sendToStorage } from '@/utils/constants';
import request from '@/utils/request';

class MajorMaintainPlan extends CsvTableBase {
  get title() {
    return ['日期', '时刻', '发布状态', '设备', '计划/实际开始时间', '计划/实际结束时间', '地区'];
  }

  get ignore() {
    return [];
  }

  get exception() {
    return [];
  }

  get alias() {
    return [['日期'], ['时刻'], ['发布状态'], ['设备'], ['计划/实际开始时间'], ['计划/实际结束时间'], ['地区']];
  }

  protected rows = 1;
  protected cols = 7;

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    super(date, sendToStorage, csvName);
    this.times = ['01:00'];
    this.init();
  }

  async work() {
    const currentRoute = TreeNode.getNodeUrl('重大设备检修计划');
    await request({
      url: '/px-spotgoods-province/boundaryConditions/queryMajorEquipmentPlanData',
      method: 'post',
      data: {
        dataTime: this.date,
        devName: '',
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
        if (res.data && res.data.length > 0) {
          this.rows = res.data.length;
          this.allData = new pd.DataFrame({
            日期: Array(this.rows).fill(this.date),
            时刻: Array(this.rows).fill('01:00'),
          });
          this.setColumnWithSingleData(this.title[2], Array(this.rows).fill('边界信息发布电力'));
          // 设备
          const divName: string[] = [];
          // 计划/实际开始时间
          const planStartTime: string[] = [];
          // 计划/实际结束时间
          const planEndTime: string[] = [];
          // 地区
          const area: string[] = [];

          res.data.forEach((item: any) => {
            divName.push(item.divName);
            planStartTime.push(dayjs(item.factEffectiveTime).format('YYYY-MM-DD HH:mm:ss'));
            planEndTime.push(dayjs(item.factTerminationTime).format('YYYY-MM-DD HH:mm:ss'));
            area.push(item.dispatcher);
          });

          this.setColumnWithData(this.title[3], divName);
          this.setColumnWithData(this.title[4], planStartTime);
          this.setColumnWithData(this.title[5], planEndTime);
          this.setColumnWithData(this.title[6], area);
        } else {
          const emptyData = Array(this.rows).fill('');
          this.allData = new pd.DataFrame({
            日期: emptyData,
            时刻: emptyData,
          });
          this.setColumnWithData(this.title[2], emptyData);
          this.setColumnWithData(this.title[3], emptyData);
          this.setColumnWithData(this.title[4], emptyData);
          this.setColumnWithData(this.title[5], emptyData);
          this.setColumnWithData(this.title[6], emptyData);
        }
      })
      .catch((err) => {
        log_error(err);
      });
  }
}

export default function majorMaintainPlan(selectedRange: string[]) {
  return new Promise(async (resolve, reject) => {
    const range = generateDateRange(selectedRange[0], selectedRange[1]);
    await TreeNode.queryNodeList();
    for (let i = 0; i < range.length; i++) {
      const date = range[i];
      const mmp = new MajorMaintainPlan(date, sendToStorage, '重大设备检修计划');
      try {
        const result = await mmp.execute();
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
