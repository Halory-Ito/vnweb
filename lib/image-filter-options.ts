import type { GameImageSource, GameImageType } from './game-image-sources'

const choices = (...values: string[]) => Object.fromEntries(values.map((v) => [v, v]))
const sizes = {
  '1920x1080': '1080P',
  '2560x1440': '2K',
  '3840x2160': '4K',
  '7680x4320': '8K',
  custom: '自定义',
}
const ratios = {
  landscape: '横图',
  portrait: '竖图',
  ...choices('16:9', '16:10', '4:3', '1:1', '9:16', '3:4'),
}
const score = choices('10', '30', '50', '100')
const orders = { score: '评分最高', mpixels: '分辨率最高', id_desc: '最新发布' }
const local = { resolution: sizes, ratio: ratios, order: { mpixels: '分辨率最高' } }
const styles = {
  cover: {
    alternate: '其他设计',
    blurred: '模糊',
    white_logo: '白色标志',
    material: '材质',
    no_logo: '无标志',
  },
  bg: { alternate: '其他设计', blurred: '模糊', material: '材质' },
  icon: { official: '官方', custom: '自定义' },
  logo: { official: '官方', white: '白色', black: '黑色', custom: '自定义' },
}
export const filterLabels = {
  resolution: '最低分辨率',
  ratio: '方向与比例',
  order: '排序方式',
  score: '最低评分',
  favorites: '最低收藏量',
  since: '上传日期起',
  maxMB: '文件大小上限',
  category: '图片分类',
  range: '热门周期',
  color: '主色调',
  format: '文件格式',
  motion: '动态类型',
  style: '资源风格',
  exact: '尺寸匹配',
}
export type FilterKey = keyof typeof filterLabels
export type FilterFields = Partial<Record<FilterKey, Record<string, string>>>
export function imageFilterFields(source: GameImageSource | '', type: GameImageType): FilterFields {
  switch (source) {
    case '':
      return {}
    case 'yandere':
    case 'konachan':
      return { ...local, score, order: orders }
    case 'danbooru':
      return {
        ...local,
        score,
        favorites: choices('10', '50', '100', '500', '1000'),
        since: {},
        maxMB: { 1: '1 MB', 5: '5 MB', 10: '10 MB', 20: '20 MB' },
        order: { ...orders, favcount: '收藏最多', rank: '热门' },
      }
    case 'gelbooru':
    case 'safebooru':
      return { resolution: sizes, score, order: { updated: '最近更新' } }
    case 'wallhaven':
      return {
        resolution: sizes,
        exact: { yes: '精确尺寸' },
        ratio: {
          landscape: '横图',
          portrait: '竖图',
          ...choices('16:9', '16:10', '21:9', '4:3', '1:1', '9:16'),
        },
        category: { '100': '综合', '010': '动漫', '001': '人物' },
        order: {
          date_added: '最新发布',
          views: '浏览最多',
          favorites: '收藏最多',
          toplist: '热门榜单',
          random: '随机',
        },
        range: {
          '1d': '1 天',
          '3d': '3 天',
          '1w': '1 周',
          '1M': '1 个月',
          '3M': '3 个月',
          '6M': '6 个月',
          '1y': '1 年',
        },
        color: {
          '660000': '红色',
          ff9900: '橙色',
          ffff00: '黄色',
          '77cc33': '绿色',
          '0066cc': '蓝色',
          '663399': '紫色',
          '000000': '黑色',
          ffffff: '白色',
        },
        format: choices('jpg', 'png'),
      }
    case 'steamgriddb':
      return {
        ...local,
        resolution: {
          ...choices('256x256', '512x512', '600x900', '920x430', '1920x620'),
          custom: '自定义',
        },
        style: styles[type],
        motion: { static: '静态', animated: '动态' },
        format: {
          ...choices('png', 'webp'),
          ...(type === 'cover' || type === 'bg' ? choices('jpeg') : {}),
        },
      }
    default:
      return local
  }
}
export function isVisibleFilter(key: FilterKey, values: Record<string, string>) {
  return (key !== 'range' || values.order === 'toplist') && (key !== 'exact' || !!values.resolution)
}
