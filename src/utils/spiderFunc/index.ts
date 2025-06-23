import dailyAheadInfo from './dailyAheadInfo';
import disclosureInfo from './disclosureInfo';
import majorMaintainPlan from './majorMaintainPlan';
import spotUnitCapacityInfo from './spotUnitCapacityInfo';
import stabilityLimit from './stabilityLimit';
import userLoad from './userLoad';
import userSideDisclosure from './userSideDisclosure';

interface SpiderFuncType {
  [index: string]: (selectedRange: string[]) => Promise<any>;
}
export default {
  dailyAheadInfo,
  disclosureInfo,
  spotUnitCapacityInfo,
  majorMaintainPlan,
  stabilityLimit,
  userSideDisclosure,
  userLoad,
} as SpiderFuncType;
