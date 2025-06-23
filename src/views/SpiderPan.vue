<template>
  <div class="luminLogoWrapper" v-show="!showCard" @click="toggleCard(true)">
    <img :src="luminLogoUrl" />
  </div>
  <el-card v-show="showCard" id="spiderPan">
    <template #header>
      <div class="header">
        <span>路明星光-江苏现货数据爬取</span>
        <el-icon @click="toggleCard(false)"><ElSwitch /></el-icon>
      </div>
    </template>
    <el-form ref="formRef" :rules="rules" :model="form" label-width="auto" style="max-width: 600px">
      <el-form-item label="名称" prop="funcName">
        <el-select v-model="form.funcName" placeholder="选择要下载的数据" style="width: 500px" :show-arrow="false">
          <el-option v-for="item in dataItemOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="时间范围" prop="dateRange" v-show="activeTab === 'daily'">
        <el-date-picker
          v-model="form.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        />
      </el-form-item>
    </el-form>
    <div style="text-align: center; margin-top: 20">
      <el-button type="primary" @click="onSubmit" :loading="loading">运行</el-button>
      <!-- <el-button type="primary" @click="onQueryAll" :loading="loading" v-show="activeTab === 'daily'">
        一键爬取全部数据
      </el-button> -->
    </div>
    <div class="resultContainer">{{ result }}</div>
  </el-card>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { FormInstance, FormRules, dayjs } from 'element-plus';
  import { GM_getResourceURL } from '$';

  import { dailyDataOptions } from '@/utils/constants';
  import spiderFunc from '@/utils/spiderFunc';
  import { log_info } from '@/utils/common';

  const formRef = ref<FormInstance>();

  const form = ref<{
    funcName: string;
    dateRange: string[];
  }>({
    funcName: '',
    dateRange: [],
  });

  const showCard = ref(false);
  const result = ref('');
  const loading = ref(false);

  function toggleCard(status: boolean) {
    showCard.value = status;
  }

  const luminLogoUrl = GM_getResourceURL('luminLogo');

  const activeTab = ref('daily');

  const dataItemOptions = ref(dailyDataOptions);

  const rules = ref<FormRules>({
    funcName: [{ required: true, message: '请选择名称' }],
    dateRange: [{ required: activeTab.value === 'daily', message: '请选择日期范围' }],
  });

  const onSubmit = async () => {
    await formRef.value?.validate((valid, fields) => {
      if (valid) {
        loading.value = true;
        result.value = '数据获取中...';
        const dateRange = form.value.dateRange.map((item) => dayjs(item).format('YYYY-MM-DD'));
        const funcName = form.value.funcName.replace('_withDateRange', '');
        if (spiderFunc[funcName]) {
          spiderFunc[funcName](dateRange)
            .then(() => {
              result.value = '获取数据成功';
            })
            .catch((err: any) => {
              log_info('组件内', err);
              loading.value = false;
              result.value = '获取数据失败，请查看控制台日志';
            })
            .finally(() => {
              loading.value = false;
            });
        } else {
          loading.value = false;
          result.value = '';
        }
      } else {
        log_info('error submit!', fields);
      }
    });
  };
</script>

<style lang="less">
  .luminLogoWrapper {
    width: 60px;
    height: 60px;
    background-color: #ffffff;
    border-radius: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    img {
      width: 50px;
    }
  }
  .el-card {
    width: 520px;
    height: 280px;
    border-radius: 4px;
  }
  .tabWrapper {
    display: flex;
    align-items: center;
    .tabItem {
      height: 30px;
      line-height: 30px;
      border-radius: 4px;
      background-color: #f0f2f5;
      padding: 0 10px;
      margin-right: 10px;
      cursor: pointer;
      font-size: 14px;
      margin-bottom: 15px;
      &.active {
        background-color: #409eff;
        color: #fff;
      }
    }
  }
  .lumin-form-item__label {
    font-weight: 400;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .label {
    font-size: 14px;
    margin-right: 10px;
    display: inline-block;
    width: 64px;
    text-align: right;
  }
  .itemContainer {
    margin-bottom: 24px;
  }
  .el-picker-panel {
    margin: 0;
  }
</style>
