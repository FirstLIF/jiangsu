import { log_error } from '@/utils/common';
import request from '@/utils/request';

interface NodeInfo {
  id: string;
  name: string;
  url: string;
}

interface NodeItem {
  currentNode: NodeInfo;
  level: number;
  name: string;
  nextNode: NodeItem[];
}

export class TreeNode {
  static nodeList: NodeItem[] = [];

  static async queryNodeList() {
    return await request({
      url: '/px-common-authcenter/auth/v2/menu/tree',
      method: 'post',
      data: {},
    })
      .then((res) => {
        if (res.status === 0 && res.data && res.data.length > 0) {
          this.nodeList = res.data;
          const spotInfo = res.data.find((item: { name: string }) => item.name === '江苏省内现货');
          const level1List = spotInfo.nextNode;
          const level2List: NodeItem[] = [];
          level1List.forEach((item: { nextNode: NodeItem[] }) => {
            level2List.push(...item.nextNode);
          });
          level2List.forEach((item: { nextNode: NodeItem[] }) => {
            this.nodeList.push(...item.nextNode);
          });
          return true;
        } else {
          log_error('获取节点列表失败', res);
        }
      })
      .catch((err) => {
        log_error(err);
        return false;
      });
  }

  static getNodeUrl(name: string) {
    const url = this.nodeList.find((item) => item.name === name)?.currentNode.url;
    if (!url) {
      log_error('获取菜单url失败', name);
    }
    return url;
  }
}
