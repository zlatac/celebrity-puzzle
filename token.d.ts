export type PEAK = 'peak'
export type VALLEY = 'valley'
export type INTERVAL_DAY_FLAGS = '1day' | '2day' | '3day' | '4day' | '5day'
export type INTERVAL_FLAGS = '1min' | '2min' | '3min' | '5min' | '7min' | '10min' 
  | '15min' | '20min' | '27min' | '30min' | '45min' | '1hour' | '4hour' | INTERVAL_DAY_FLAGS | 'none'
export type TRADING_FLAGS = 'regular' | 'precision'
export type PROFIT_PURSUIT = 'tiny' | 'small' | 'large' | 'intra' | 'anom'
export type ACTION = 'in' | 'out' | 'profit out'

export interface IPrice {
  price: number;
  date: string;
  epochDate?: number;
}

export interface IPriceHistory extends IPrice {
  type: PEAK | VALLEY;
  flags: Array<INTERVAL_FLAGS|TRADING_FLAGS>; 
}

export interface ICurrentPrice extends IPrice {
  flags: Array<INTERVAL_FLAGS|TRADING_FLAGS>; 
}

export interface IPosition extends IPrice {
  position: boolean;
  positionAnchor?: number;
  originalPrice?: number;
  profitChunkPrice?: number | undefined;
  _price: number;
  set price(val: number): number;
  get price(): number;
}

export interface ITradingIntervalInspection {
   peakCaptured: boolean;
   valleyCaptured: boolean;
   currentPriceExecuted: boolean;
   epochDate: number;
   inspectionEpochDate: number;
   index: number;
   hourMinute: string;
   peakPrice: number;
   valleyPrice: number;
   currentPrice: ICurrentPrice;
}

export interface IPrecisionIntervalInspection {
   currentPriceExecuted: boolean;
   epochDate: number;
   inspectionEpochDate: number;
   index: number;
   hourMinute: string;
   currentPrices: ICurrentPrice[];
   peakCurrentPrice: ICurrentPrice;
   lastCurrentPrice: number;
}

export class IPriceAnalysis {
  _peakValleyHistory: IPriceHistory[];
  _currentPrice: ICurrentPrice;
  _currentPosition: IPosition;
  _isCrypto: boolean;
  _priceTradingInterval: string;
  get peakValleyProgressionOrder(): IPriceHistory[]
  get todaysDateMidnight(): number
  get dateExistsForCurrrentPosition(): boolean
  get peakOnlyProgressionOrder(): IPriceHistory[]
  get valleyOnlyProgressionOrder(): IPriceHistory[]
  get highestPeakToday(): IPriceHistory | undefined
  get lowestValleyToday(): IPriceHistory | undefined
  get highestPeakAndLowestValleyToday(): IPriceHistory[]
  get closestPeakToToday(): IPriceHistory | undefined
  get closestHighestPeak(): IPriceHistory | undefined
  get peakValleyBeforeToday(): IPriceHistory[]
  get peakValleyToday(): IPriceHistory[]
  get todaysPeakValleySnapshot(): IPriceHistory[]
  get isCurrentPositionStuck(): boolean
  findAnchorPeak(): IPriceHistory | undefined
  findAnchorValley(): IPriceHistory | undefined
  findAnchor(): IPriceHistory | undefined
  findOptimalClosestHighestPeak(): IPriceHistory | undefined
  priceSlope(): {value: number; positive: boolean; negative: boolean;} | undefined
}

export interface IPriceStore {
  lastPrice: IPrice | undefined;
  previousLastPrice: IPrice | undefined;
  marketHighLowRange: {
    _high: IPrice | undefined;
    get high(): IPrice | undefined
    set high(x: number): void;
    _low: IPrice | undefined
    get low(): IPrice | undefined
    set low(x: number): void;
    get lowToHighDelta(): number | undefined
    get precisionLowToPrecisionHighDelta(): number | undefined
    executedLows: Map<string, Set<number>>;
    precisionLow: IPrice | undefined
    precisionHigh: IPrice | undefined
    postStartTimePrecisionLow: IPrice | undefined
    postStartTimePrecisionHigh: IPrice | undefined
    postCurrentPositionLow: IPrice | undefined
    postCurrentPositionHigh: IPrice | undefined
    eventTarget: EventTarget
    anomalySettings: {
      preAnchor: undefined | number;
      anchor: undefined | number;
      postAnchor: undefined | number;
      timeoutInstance: undefined | number;
      triggerThreshold: undefined | number;
      profitThreshold: undefined | number;
      executionMinute: undefined | number;
      get netProfitPercentage(): number | undefined;
    },
    priceCssSelector: () => HTMLElement | Node,
    get currentPrice(): IPrice | undefined,
  };
  set yesterdayClosePrice(): void;
  set openPrice(): void;
  get yesterdayClosePrice(): IPrice | undefined;
  get openPrice(): IPrice | undefined;
  _yesterdayClosePrice: IPrice | undefined;
  _openPrice: IPrice | undefined;
  isUpwardTrendDayToDay: boolean;
  peakValleyHistory: IPriceHistory[];
  highestPeakAndLowestValleyToday: {[key: string]: IPriceHistory[]};
  todaysPeakValleySnapshot: {[key: string]: IPriceHistory[]};
  currentPosition: {[key: string]: IPosition};
  analysis: {[key: string]: () => Object};
  priceTimeIntervalsToday: {[key: string]: Map<string, ITradingIntervalInspection>;};
  precisionTimeIntervalsToday: {[key: string]: Map<string, IPrecisionIntervalInspection>;};
  uploadTodaysPriceTime: undefined | number;
}

export interface ICodeBackendSettings {
  tradingInterval?: string;
  precisionInterval?: string;
  autoEntry?: number;
  autoEntryMultiplier?: number;
  autoExit?: number;
  manualEntry?: number;
  manualExit?: number;
  profit?: number;
  loss?: number;
  leaveProfitBehind?: boolean;
  profitChunkExit?: number;
}

export interface IStockVision {
  positionIn: {[key:string]: boolean};
  notificationInProgress: {[key:string]: boolean};
  lastNotificationSent: {
    [key:string]: {
      tokenOrStockCode: string;
      message: string;
      currentPrice: number;
      action: ACTION;
      anchorPrice: number | string;
      isProfitChunkExit: boolean;
    } | {}
  };
  mutationObservers: {[key:string]: MutationObserver};
  consoleClearInstance: number;
  // windowCloseEventListener: EventListener;
  code: string;
  statusTimeoutList: number[];
  statusTimeoutInstance: undefined | number;
  statusCounter: number;
  intervalInspectorInstance: {
    [key: string]: undefined | number;
  };
  timeoutInspectorInstance: {
    [key: string]: undefined | number;
  };
  tinyExitTimeoutInstance: number;
  serverUrl: string;
  localServerUrl: string;
  notificationServerUrl: string;
  tradingStartTime: number[];
  tradingEndTime: number[];
  priceStore: IPriceStore
  tools: {[key:string]: Function};
  settings: {
    [key:string]: {
      tradingInterval: INTERVAL_FLAGS;
      precisionInterval: INTERVAL_FLAGS;
      experiment: boolean;
      isCrypto: boolean;
      _profitThreshold: undefined | number;
      get profitThreshold(): undefined | number;
      set profitThreshold(val: number): void;
      profitChunkThreshold: undefined | number;
      lossThreshold: undefined | number;
      entryPercentageThreshold: undefined | number;
      exitPercentageThreshold: undefined | number;
      entryMultiplier: undefined | number;
      manualEntryPriceThreshold: undefined | number;
      manualExitPriceThreshold: undefined | number;
      entryPrecisionThreshold: undefined | number;
      maxTinyEntryPercentageThreshold: undefined | number;
      tinyRunAwayDeltaThreshold: undefined | number;
      tinyObservedDailyProfitWindow: undefined | number;
      intraLowEntry?: undefined | number;
      intraLowExit?: undefined | number;
      intraHighEntry?: undefined | number;
      intraHighExit?: undefined | number;
      intraTimeoutInstance?: undefined | number;
      intraBleedingProfitThreshold?: undefined | number;
    };
  };
  server: {
    production: {cloud: string; local: string;};
    development: {cloud: string; local: string;};
  };
  cssSelectors: {
    [key:string]: {
      [key]: Function;
      price: (code?: string) => HTMLElement | Node;
    }
  };
  constants: {};
  reports: {
    dateIn: string;
    dateOut: string;
    code: string;
    anchorIn: number;
    anchorOut: number;
    volatilityIn: boolean;
    volatilityOut: boolean;
    priceIn: number;
    priceOut: number;
    anchorProfitLoss: number;
    profitLoss: number;
    chunkOut: boolean;
  }[];
  processTracker: {
    tradingInterval: {[key: string]: number};
    uploadHistory: number;
    tinyExit: number;
  }
  cache: Map<string, Map<string, any>>
}

/** STOCK_VISION_TRADE */
export type ACCOUNT_NAMES = 'rsp' | 'cash' | 'tfsa' | 'margin' 
export type STRATEGY_NAMES = 'gen' | 'wave' | 'anom' | 'baby' | 'tiny' | 'intra' | 'hold'
export type ACCOUNT_CURRENCIES = {USD: string; CAD: string};
export type ACCOUNT_STRATEGY_NAMES = string
export interface ICboeQuoteResponse {
    symbol_name: string;
    trade_time: string;
    book: string;
    last: string;
    prev_close: string;
    change: string;
    change_pct: string;
    symb_name: string;
    company_name: string;
    primary_listing_exchange: string;
    high: string;
    low: string;
    one_yr_high: string;
    one_yr_low: string;
    volume: string;
    name: string;
    state: string;
    open: string;
    ask_shares: number;
    bid_shares: number;
    ask_price: string;
    bid_price: string;
    ts: string;
    market_cap: number;
}
export interface IQuestradeQuoteResponse {
    securityUuid: string;
    symbol: string;
    currency: string;
    lastPrice: number;
    priceChangeAmount: number;
    priceChangePercent: number;
    bidPrice: number;
    bidSize: number;
    askPrice: number;
    askSize: number;
    midPrice: number;
    dailyHighPrice: number;
    dailyLowPrice: number;
    volume: number;
    isRealtime: boolean;
    afterHourLastPrice: number;
    afterHourPriceChangeAmount: number;
    afterHourPriceChangePercent: number;
    snapDateTime: string;
    exchangeStatus: string | 'Open' | 'Post-market';
    lastTrade: string;
    openPrice: number;
}
export interface IQuestradeOrder {
  security: {
      securityUuid: string;
      symbol: string;
      isQuotable: boolean;
      description: string;
      currency: string;
      type: string;
      displayName: string;
      option: null;
  };
  account: {
      accountUuid: string;
      number: string;
      name: string;
      detailType: string;
  };
  orderStatement: string;
  cancelledQuantity: number;
  openQuantity: number;
  isDefaultRouted: boolean;
  isConditional: boolean;
  isModifiable: boolean;
  isCancellable: boolean;
  isDollarValueBased: boolean;
  hasSpecialInstructions: boolean;
  action: string;
  goodTillDate: null | string;
  orderUuid: string;
  createdDateTime: string;
  status: string;
  clientSideAction: string;
  totalQuantity: number;
  dollarValue: null|number;
  limitPrice: number;
  stopPrice: number;
  duration: string;
  type: string;
  bracket: null;
  bracketGroupUuid: null|string;
  crossZeroGroupUuid: null|string;
  venue: null|string;
  exchangeOrderId: string;
  parentOrderUuid: string;
  strategyType: null|string;
  specialInstructions: {
      summary: null|string;
      isAnonymous: boolean;
      isAllOrNone: boolean;
      isPostOnly: boolean;
      minimumQuantity: number;
      icebergQuantity: number;
  };
  route: string;
  subRoute: string;
  note: null|string;
  totalFees: number;
  updatedDateTime: string; //ISO format 
  filledQuantity: number;
  averageFilledPrice: number;
  stopPriceType: null|string;
  limitPriceType: string;
  rejectionReason: null|string;
  triggerPrice: number;
  rootOrderUuid: string;
  legs: null;
}
export interface IQuestradeOrdersResponse {
  data: IQuestradeOrder[]
}
export interface IQuestradeSubmitResponse {
  orderUuid: string;
}
export interface IQuestradeSubmitErrorResponse {
  code: string; //http status code
  message: string; // reason for error
  resource: string;
  timestamp: string;
}
export interface ITradeCheckResponse extends IQuestradeQuoteResponse {
  code: string;
  primaryCode: string;
  confirmationLink: string;
  position: boolean;
  downwardVolatility: boolean;
  immediateExecution: boolean;
  observationPrice: number;
  profitChunk: {
    isValid: boolean;
    minDelta: number;
    links: {
      confirm: string;
      chunkConfirm: string;
    }
    quantityRemaining?: number | undefined
  };
  anomaly: IPriceStore['marketHighLowRange']['anomalySettings'];
}
export interface ITradeOrder extends ITradeCheckResponse {
  executed?: boolean;
  accepted?: boolean;
  broken?: boolean;
  orderId?: string | undefined;
  rootOrderId?: string | undefined;
  capital: number;
  quantity?: number;
  checkCount?: number;
  modify?: boolean;
  partialExecution?: boolean;
  openQuantity?: number;
  filledQuantity: number;
  timeSubmitted?: string;
  statusUpdatedTime?: string;
  priceSubmitted?: string|number;
  priceSubmittedHistory?: (string|number)[];
  entryOrderId?: string | undefined;
  accountId?: string;
}

export interface ITradeFeatureFlags {
  tinySlowSpeed: boolean;
  tinyPriceDecision: boolean;
  extractQuotes: boolean;
}

export interface IStockVisionTrade {
  pollServerInProgress: boolean;
  pollServerInstance: undefined | number;
  pollServerErrorCount: number;
  processOrderQueueInProgress: boolean;
  investigateOrderQueueInProgress: boolean;
  modifyOrderQueueInProgress: boolean;
  newOrdersReceived: boolean;
  keepAwakeInstances: number[];
  eventSourceInstance: EventSource;
  investigateIntervalInstance: undefined | number;
  remoteStorageTimeoutInstance: undefined | number;
  extractQuotesIntervalInstance: undefined | number;
  tools: {[key:string]: Function | Object;};
  brokerage: {
    name: 'questrade' | 'ibkr';
  };
  accounts: {
    [key: ACCOUNT_STRATEGY_NAMES]: {
      id: string;
      accountType: number;
      strategyType: number;
      accountNumber?: number; 
      currencies?: {
        [Property in keyof ACCOUNT_CURRENCIES]?: {
          capital: number;
          balance: number;
          reservePercentage: number | 20;
          capitalPerStock?: number;
        }
      };
    }
  };
  securities: {
    [key: string]: {
      securityId: string;
      sector: string;
      extract?: boolean;
    }
  };
  codes: {
    [key: string]: {
      capital: number;
      highRiskThreshold: number;
      chunkSellThreshold: number;
      accountName?: ACCOUNT_STRATEGY_NAMES;
      currency?: number;
    }
  };
  orders: ITradeOrder[];
  orderHistory: {
    [key:string]: {
      quantity: number;
      orderId: string;
      price: string | number;
    };
  };
  featureFlags: ITradeFeatureFlags;
}