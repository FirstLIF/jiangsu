import * as pd from 'danfojs';

import { log_error, log_info, setPrefix } from '@/utils/common';
import { saveFileToLocal } from '@/utils/constants';
import request, { luminBaseUrl } from '@/utils/request';

abstract class CsvTableBase {
  abstract get title(): string[];
  abstract get exception(): string[];
  abstract get ignore(): string[];
  abstract get alias(): string[][];

  protected rows: number = 0;
  protected cols: number = 0;
  protected times: string[] = [];
  protected allData = new pd.DataFrame([]);
  protected columnStats: boolean[] = [];

  sendToStorage: boolean;
  csvName: string;
  date: string;

  constructor(date: string, sendToStorage: boolean, csvName: string) {
    if (new.target === CsvTableBase) {
      throw new Error('禁止使用基类');
    }
    this.date = date;
    this.sendToStorage = sendToStorage;
    this.csvName = csvName;
  }

  protected init() {
    log_info(this.date, `${this.sendToStorage}`, this.csvName);
    this.columnStats = new Array(this.cols).fill(false);
    const dateColumn = Array(this.rows).fill(this.date);
    this.allData = new pd.DataFrame({ init: Array(this.rows).fill('') });

    this.setColumnWithSingleData('日期', dateColumn);
    this.allData.drop({ columns: ['init'], inplace: true });
    this.setColumnWithData('时刻', this.times);
  }

  findColumnIndex(colName: string): number {
    let idx: number = -1;
    for (let i = 0; i < this.cols; i++) {
      if (this.alias[i].includes(colName)) {
        idx = i;
        break;
      }
    }
    return idx;
  }

  setColumnWithSingleData(colName: string, data: any): boolean | void {
    const idx: number = this.findColumnIndex(colName);
    if (idx === -1) {
      if (this.ignore.includes(colName)) {
        return;
      }
      log_error(colName + '不是表头中需要的数据列，请检查');
      return false;
    }
    this.columnStats[idx] = true;
    this.allData.addColumn(colName, data, { inplace: true });
  }

  setColumnWithData(colName: string, data: any[]): void {
    const idx: number = this.findColumnIndex(colName);
    if (idx === -1) {
      if (this.ignore.includes(colName)) {
        return;
      }
      log_error(colName + '不是表头中需要的数据列，请检查');
      return;
    }
    if (data.length !== this.rows) {
      log_error('数据长度应为 ' + this.rows + '，实际为 ' + data.length + '\n数据为：' + data);
    }
    this.columnStats[idx] = true;
    this.allData.addColumn(colName, data, { inplace: true });
  }

  check(): void {
    for (let i = 0; i < this.cols; i++) {
      if (!this.columnStats[i] && !this.exception.includes(this.title[i])) {
        log_error('数据中的' + this.title[i] + '（' + this.alias[i] + '）列未爬取，请检查');
      }
    }
  }

  outputString() {
    const titleFormatted: string = this.title.map((value) => `"${value}"`).join(',');
    let allDataFormatted: string = '';
    const dataIsEmpty =
      this.allData.shape[0] === 1 && // 只有一行
      (this.allData.values as (string | number | boolean)[][])[0].every((val) => val === '');

    if (!dataIsEmpty) {
      allDataFormatted = (this.allData.values as (string | number | boolean)[][])
        .map((row) => row.map((value) => (value == null || value === '' ? `""` : `"${value}"`)).join(','))
        .join('\n');
    }

    return titleFormatted + '\n' + allDataFormatted;
  }

  dataToCsvFile() {
    const filledData = this.allData.values.map((row: any) =>
      row.map((val: string) => (val == null || val === '' ? '' : `"${val}"`))
    );
    const filledColumns = this.allData.columns.map((col) => (col === '' ? '' : `"${col}"`));
    this.allData = new pd.DataFrame(filledData, { columns: filledColumns });
    pd.toCSV(this.allData, {
      fileName: `${this.csvName}_${this.date}.csv`,
      download: saveFileToLocal,
      header: true,
    });
  }

  abstract work(): Promise<void>;

  async toStorage(): Promise<void> {
    log_info(`开始上传 ${this.csvName} ${this.date} 数据...`);
    const response = await request<any, { status: string }>({
      url: `${luminBaseUrl}/postJiangsuData/${this.csvName}`,
      method: 'POST',
      data: {
        date: this.date,
        value: this.outputString(),
      },
    });

    if (response.status !== 'Success.') {
      log_error(`上传 ${this.date} 数据失败`, response);
    } else {
      log_info(`上传 ${this.date} 数据成功`);
    }
  }

  execute<T>(): Promise<T> {
    return new Promise(async (resolve, reject) => {
      try {
        setPrefix(this.csvName);
        await this.work();
        this.check();
        if (this.sendToStorage) {
          await this.toStorage();
        } else {
          log_info(this.outputString());
          this.dataToCsvFile();
        }
        log_info(this.date + ' 的数据爬取成功');
        resolve(true as unknown as T);
      } catch (error) {
        reject(error);
      }
    });
  }
}

export default CsvTableBase;
