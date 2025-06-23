export const dailyDataOptions = [
  {
    label: '事前信息披露边界信息96分数据',
    value: 'dailyAheadInfo',
  },
  {
    label: '事前信息披露出清96分数据',
    value: 'disclosureInfo',
  },
  {
    label: '现货机组开停容量',
    value: 'spotUnitCapacityInfo',
  },
  {
    label: '重大设备检修计划',
    value: 'majorMaintainPlan',
  },
  {
    label: '稳定限额',
    value: 'stabilityLimit',
  },
  {
    label: '用户侧出清96分数据',
    value: 'userSideDisclosure',
  },
  {
    label: '用户负荷',
    value: 'userLoad',
  },
];

export const allDataOptions = [];

export const sendToStorage = import.meta.env.VITE_SEND_TO_STORAGE === 'true';
export const saveFileToLocal = import.meta.env.VITE_SAVE_FILE_TO_LOCAL === 'true';
