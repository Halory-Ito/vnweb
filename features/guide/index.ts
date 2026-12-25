import {
  searchGuidesApi,
  importGuideApi,
  getGuideApi,
  getGuideListApi,
  deleteGuidesApi,
  exportGuidesApi,
  updateGuideProgressApi,
  getRouteApi,
  getEndingsApi,
  getEndingApi,
  getStepsApi,
  createRouteApi,
  getRouteOptionsApi,
  createEndingApi,
  getEndingOptionsApi,
  createStepApi,
  validateGuideJson,
  GuideEndingOption,
  GuideEndingWithProgress,
  GuideListItem,
  GuideRouteOption,
} from './guide-api'
import { EndingDetailView } from './views/ending-detail-view'
import GameGuideView from './views/game-guide-view'
import GuideCardList from './views/guide-card-list'
import { GuideDetailView } from './views/guide-detail-view'
import GuideToolArea from './views/guide-tool-area'
import { RouteDetailView } from './views/route-detail-view'

export {
  GuideCardList,
  GuideToolArea,
  GuideDetailView,
  RouteDetailView,
  EndingDetailView,
  GameGuideView,
}
export { getGuideProgressColor, GUIDE_PROGRESS_BAR_CLASS } from './lib/guide-progress'
export { useGuideGameBackground } from './hooks/use-guide-game-background'
export { useGuideSelection } from './hooks/use-guide-selection'
export {
  type GuideEndingOption,
  type GuideEndingWithProgress,
  type GuideListItem,
  type GuideRouteOption,
}

export {
  searchGuidesApi,
  importGuideApi,
  getGuideApi,
  getGuideListApi,
  deleteGuidesApi,
  exportGuidesApi,
  updateGuideProgressApi,
  getRouteApi,
  getEndingsApi,
  getEndingApi,
  getStepsApi,
  createRouteApi,
  getRouteOptionsApi,
  createEndingApi,
  getEndingOptionsApi,
  createStepApi,
  validateGuideJson,
}
