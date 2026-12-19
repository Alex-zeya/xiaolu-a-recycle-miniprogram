// 上门回收和回收箱共用的配图。只决定图标，不更改后台品类或箱体状态。
const byType = {
  0: 'bottle', 1: 'textiles', 2: 'paper', 3: 'metal', 4: 'bottle',
  5: 'glass', 6: 'battery', 7: 'phone', 8: 'organics',
  101: 'textiles', 102: 'textiles', 201: 'paper', 202: 'paper',
  401: 'bottle', 402: 'bottle',
};

const byName = [
  [/鞋/, 'shoe'],
  [/裤/, 'pants'],
  [/被|床/, 'sheets'],
  [/纺织|布|袜|毛巾/, 'fabric'],
  [/衣|服装/, 'textiles'],
  [/手机|数码|电子产品/, 'phone'],
  [/有害|电池/, 'battery'],
  [/玻璃/, 'glass'],
  [/易拉罐|金属|铁|铝|铜/, 'metal'],
  [/纸|书|报刊/, 'paper'],
  [/塑|瓶/, 'bottle'],
  [/厨余|果皮|餐厨/, 'organics'],
];

export function materialIcon(name, boxType) {
  const type = boxType == null || boxType === '' ? null : byType[Number(boxType)];
  const match = byName.find(([pattern]) => pattern.test(name || ''));
  // 旧衣类箱体可能细分成旧鞋、被套等，优先展示具体物品。
  const icon = type && type !== 'textiles' ? type : match?.[1] || type || 'leaf';
  return '/static/images/eco/' + icon + '.png';
}
