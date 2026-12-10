//@ts-check
/**
 * @typedef { import("globals") }
 * @typedef { import("token").IPriceHistory } PriceHistory
 * @typedef { import("token").IPrice } Price
 * @typedef { import("token").ICurrentPrice } CurrentPrice
 * @typedef { import("token").IPosition } Position
 * @typedef { import("token").INTERVAL_FLAGS } IntervalFlags
 * @typedef { import("token").TRADING_FLAGS } TradingFlags
 * @typedef { import("token").PROFIT_PURSUIT } ProfitPursuit
 * @typedef { import("token").ACTION } Action
 * @typedef { import("token").ICodeBackendSettings } CodeBackendSettings
 * @typedef { import("token").ITradingIntervalInspection } TradingIntervalInspection
 * @typedef { import("token").IPrecisionIntervalInspection } PrecisionIntervalInspection
 * @typedef { import("token").IStockVision } StockVision
 * 
 * @typedef { import("token").ITradeCheckResponse } TradeCheckResponse
 * @typedef { import("token").ITradeOrder } TradeOrder
 * @typedef { import("token").ICboeQuoteResponse } CboeQuoteResponse
 * @typedef { import("token").IQuestradeQuoteResponse } QuestradeQuoteResponse
 * @typedef { import("token").IQuestradeSubmitResponse |  import("token").IQuestradeSubmitErrorResponse} QuestradeSubmitResponse
 * @typedef { import("token").IQuestradeOrdersResponse } QuestradeOrdersResponse
 * @typedef { import("token").IQuestradeOrder } QuestradeOrder
 * @typedef { import("token").IStockVisionTrade } SVisionTrade
 */

// @ts-ignore
class ProjectStockVision {
    constructor() {}
    /** @type {BroadcastChannel} */
    static currentStateBroadCastChannel = undefined
    /** @type {Map<string, {}>} */
    static currentStateFromBroadcast = new Map()
    
    static vision = class Vision {
        // Use sessionStorage to separate concern for a stock code browser session
        // Use localStorage to share data between multiple tabs/windows of the same domain
        /** livecoinwatch.com */
        // MAKE SURE SITE IS IN $CAD BEFORE OBSERVING 
        // let ob = new MutationObserver(projectStockVision('toby2',5.95e-8, 6.1e-8, true))
        // ob.observe(document.querySelector('.coin-price-large .price'), {subtree: true,characterData: true, characterDataOldValue: true})
        /** nasdaq.com */
        // let ob = new MutationObserver(projectStockVision('tsla',undefined,undefined,undefined, 0.1, 0.3))
        // ob.observe(document.querySelector('nsdq-quote-header').shadowRoot.querySelector('div.nsdq-quote-header__pricing-information-saleprice'), {subtree: true,characterData: true, characterDataOldValue: true})
        #code
        #projectParameters
        #manualEntryPrice
        #manualExitPrice
        #isCrypto
        #entryPercentage
        #exitPercentage
        #tradingInterval
        #precisionInterval
        /** @type {CurrentPrice} */
        #mutationCurrentPrice

        /**
         * vision
         * @param {string} codeInput 
         * @param {number | undefined} manualEntryPrice 
         * @param {number | undefined} manualExitPrice 
         * @param {boolean} isCrypto 
         * @param {number} entryPercentage 
         * @param {number} exitPercentage 
         * @param {IntervalFlags} [tradingInterval]
         * @param {IntervalFlags} [precisionInterval]
         */
        constructor(codeInput, manualEntryPrice, manualExitPrice, isCrypto = false, entryPercentage, exitPercentage, tradingInterval = '1hour', precisionInterval = '5min') {
            this.#code = Vision.PriceAnalysis.codeFormat(codeInput)
            this.#projectParameters = arguments
            this.#manualEntryPrice = manualEntryPrice
            this.#manualExitPrice = manualExitPrice
            this.#isCrypto = isCrypto
            this.#entryPercentage = entryPercentage
            this.#exitPercentage = exitPercentage
            this.#tradingInterval = tradingInterval
            this.#precisionInterval = precisionInterval

            this.traderSetUp()
        }

        static PriceAnalysis = class PriceAnalysis {
            _peakValleyHistory;
            _currentPrice;
            _currentPosition;
            _code;
            /** @type {boolean} _isCrypto */
            _isCrypto;
            /** @type {IntervalFlags} _priceTradingInterval */
            _priceTradingInterval;
            /** @type {true} IN */
            static IN = true
            /** @type {false} OUT */
            static OUT = false
            /** @type {'peak'} PEAK */
            static PEAK = 'peak'
            /** @type {'valley'} VALLEY */
            static VALLEY = 'valley'
            /** @type {'stockvision'} PROJECT_NAME */
            static PROJECT_NAME = 'stockvision'
            /** @type {{[key: string]: IntervalFlags}} TRADING_INTERVAL */
            static TRADING_INTERVAL = {
                oneMinute: '1min',
                twoMinute: '2min',
                threeMinute: '3min',
                fiveMinute: '5min',
                sevenMinute: '7min',
                tenMinute: '10min',
                fifteenMinute: '15min',
                twentyMinute: '20min',
                twentySevenMinute: '27min',
                thirtyMinute: '30min',
                fourtyFiveMinute: '45min',
                oneHour: '1hour',
                fourHour: '4hour',
                oneDay: '1day',
                twoDay: '2day',
                threeDay: '3day',
                fourDay: '4day',
                fiveDay: '5day',
                none: 'none'
            }
            
            static ONE_MINUTE_IN_MILLISECONDS = 1000 * 60

            static ONE_HOUR_IN_MILLISECONDS = PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS * 60

            /** @type {number} TWENTYFOUR_HOURS_IN_MILLISECONDS */
            static TWENTYFOUR_HOURS_IN_MILLISECONDS = PriceAnalysis.ONE_HOUR_IN_MILLISECONDS * 24

            /** @type {{[key: string]: number}} TRADING_INTERVAL_SECONDS */
            static TRADING_INTERVAL_SECONDS = {
                [PriceAnalysis.TRADING_INTERVAL.oneMinute]: 1 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.twoMinute]: 2 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.threeMinute]: 3 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.fiveMinute]: 5 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.sevenMinute]: 7 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.tenMinute]: 10 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.fifteenMinute]: 15 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.twentyMinute]: 20 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.twentySevenMinute]: 27 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.thirtyMinute]: 30 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.fourtyFiveMinute]: 45 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.oneHour]: 60 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.fourHour]: 60 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS * 4,
                [PriceAnalysis.TRADING_INTERVAL.oneDay]: 1 * PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.twoDay]: 2 * PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.threeDay]: 3 * PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.fourDay]: 4 * PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS,
                [PriceAnalysis.TRADING_INTERVAL.fiveDay]: 5 * PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS,
            }

            static QUOTE_WEBSITES = {
                LIVE_COIN_WATCH: 'livecoinwatch',
                WEBULL: 'webull',
                NASDAQ: 'nasdaq',
                GOOGLE: 'google',
                CBOE: 'cboe',
                YAHOO: 'yahoo',
                LOCAL: 'local'
            }

            static EXCHANGES = {
                NASDAQ: 'nasdaq',
                NYSE: 'nyse',
            }

            static swapObjectKeysAndValues(obj) {
                return Object.entries(obj)
                    .reduce((previous, current) => {
                        previous[current[1]] = current[0]
                        return previous
                    }, {})
            }

            static get REVERSED_TRADING_INTERVAL_SECONDS() {
                return PriceAnalysis.swapObjectKeysAndValues(PriceAnalysis.TRADING_INTERVAL_SECONDS)
            }

            static get TRADING_INTERVAL_DAYS() {
                const twentyFourHoursInMiliSeconds = PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS
                const transformation = Object.entries(PriceAnalysis.TRADING_INTERVAL_SECONDS).map((item) => {
                    if (item[1] < twentyFourHoursInMiliSeconds) {
                        item[1] = 1
                        return item
                    }

                    item[1] =  item[1]/twentyFourHoursInMiliSeconds
                    return item
                })
                return Object.fromEntries(transformation)
            }


            static EVENT_NAMES = {
                destroyCode: `${PriceAnalysis.PROJECT_NAME}_destroyCode`,
                setFutureInterval: `${PriceAnalysis.PROJECT_NAME}_setFutureInterval`,
                monitorReport: `${PriceAnalysis.PROJECT_NAME}_monitorReport`,
                statusUpdate: `${PriceAnalysis.PROJECT_NAME}_statusUpdate`,
                currentState: `${PriceAnalysis.PROJECT_NAME}_currentState`,
                tinyExit: `${PriceAnalysis.PROJECT_NAME}_tinyExit`,
            }

            /** @type {{[key: string]: TradingFlags}} TRADING_FLAGS */
            static TRADING_FLAGS = {
                REGULAR: 'regular',
                PRECISION: 'precision',
            }

            /** @type {{[key: string]: ProfitPursuit}} PROFIT_PURSUIT */
            static PROFIT_PURSUIT = {
                TINY: 'tiny',
                SMALL: 'small',
                LARGE: 'large',
                INTRA: 'intra',
                ANOM: 'anom',
            }

            /** @type {{[key: string]: number}} ENTRY_MULTIPLIER */
            static ENTRY_MULTIPLIER = {
                [PriceAnalysis.PROFIT_PURSUIT.TINY]: 1,
                [PriceAnalysis.PROFIT_PURSUIT.INTRA]: 1,
                [PriceAnalysis.PROFIT_PURSUIT.SMALL]: 3,
                [PriceAnalysis.PROFIT_PURSUIT.LARGE]: 3
                
            }

            static entryExitPricePrecisionThreshold = 0.12

            /** @type {{[key: string]: Action}} ACTION */
            static ACTION = {
                IN: 'in',
                OUT: 'out',
                PROFIT_OUT: 'profit out',
            }

            /** @type {{[key: string]: string}} REVERSED_ACTION */
            static get REVERSED_ACTION() {
                return PriceAnalysis.swapObjectKeysAndValues(PriceAnalysis.ACTION)
            }

            /**
             * 
             * @param {readonly PriceHistory[]} history 
             * @param {CurrentPrice} currentPrice 
             * @param {Position} currentPosition 
             * @param {boolean} isCrypto 
             * @param {number} entryThreshold 
             * @param {number} exitThreshold 
             * @param {IntervalFlags} priceTradingInterval 
             * @param {IntervalFlags} pricePrecisionInterval 
             * @param {string} code 
             */
            constructor(history = [], currentPrice, currentPosition, isCrypto = false, entryThreshold, exitThreshold, priceTradingInterval, pricePrecisionInterval, code) {
                try {
                    const now = Date.now()
                    this._isCrypto = isCrypto
                    this._entryThreshold = entryThreshold
                    this._exitThreshold = exitThreshold
                    this._peakValleyHistory = Array.from(history)
                    this._currentPrice = currentPrice
                    this._currentPosition = currentPosition
                    this._priceTradingInterval = priceTradingInterval
                    this._code = code

                    if (this.dateExistsForCurrrentPosition) {
                        this._currentPosition.epochDate = this.transformDateToEpochMiliseconds(this._currentPosition.date)
                    }
                } catch (error) {
                    console.log('Ida Trader Bot - PRICE ANALYSIS CONSTRUCTOR', error)
                }
            }

            /** @returns {PriceHistory[]} peakValleyProgressionOrder */
            get peakValleyProgressionOrder() {
                /** @type {PriceHistory[]} */
                const finalOutput = this._peakValleyHistory.reduce((previous, current) => {
                    const flagsEmpty = current.flags.length === 0
                    if (!('epochDate' in current)) {
                        // Needed for manual addition of price histories without epochDate
                        current.epochDate = this.transformDateToEpochMiliseconds(current.date)
                    }
                    if (PriceAnalysis.TRADING_INTERVAL_SECONDS[this._priceTradingInterval] === undefined) {
                        previous.push(current)
                        return previous
                    }
                    if (current.flags.includes(this._priceTradingInterval) || (flagsEmpty && current.epochDate < this.todaysDateMidnight)){
                        previous.push(current)
                    }

                    return previous
                }, [])

                finalOutput.sort((a,b) => {
                    // ascending date
                    if (a.epochDate < b.epochDate) {
                        return -1
                    }
                    if (a.epochDate === b.epochDate) {
                        return 0
                    }
                    return 1
                })

                Object.defineProperty(this, 'peakValleyProgressionOrder', {
                    // affects only object and not the class
                    get() {
                        return finalOutput;
                    },
                });
                // console.log('memoized')
                
                return this.peakValleyProgressionOrder
                
            }

            get todaysDateMidnight () {
                const today = new Date()
                return today.setHours(0,0,0,0)
            }

            get dateExistsForCurrrentPosition() {
                return typeof this._currentPosition === 'object' && 'date' in this._currentPosition
            }

            /** @returns {PriceHistory[]} */
            get peakOnlyProgressionOrder() {
                return this.peakValleyProgressionOrder.filter((item) => item.type === PriceAnalysis.PEAK)
            }

            /** @returns {PriceHistory[]} */
            get valleyOnlyProgressionOrder() {
                return this.peakValleyProgressionOrder.filter((item) => item.type === PriceAnalysis.VALLEY)
            }

            /**
             * @returns {PriceHistory | undefined}
             */
            get highestPeakToday() {
                const peaks = this.peakOnlyProgressionOrder.filter((item) => item.epochDate > this.todaysDateMidnight)
                if (peaks.length === 0) {
                    return undefined
                }
                const prices = peaks.map((item) => item.price)
                const maxPrice = Math.max(...prices)
                const maxPriceIndex = prices.lastIndexOf(maxPrice)
                return peaks[maxPriceIndex]
            }

            /** @returns {PriceHistory | undefined} */
            get lowestValleyToday() {
                const valleys = this.valleyOnlyProgressionOrder.filter((item) => item.epochDate > this.todaysDateMidnight)
                if (valleys.length === 0) {
                    return undefined
                }
                const valleyPrices = valleys.map((peak) => peak.price)
                const minPrice = Math.min(...valleyPrices)
                const minPriceIndex = valleyPrices.lastIndexOf(minPrice)

                return valleys.at(minPriceIndex)
            }

            /** @returns {PriceHistory[]} */
            get highestPeakAndLowestValleyToday() {
                const list = []
                this.lowestValleyToday !== undefined ? list.push(this.lowestValleyToday) : null
                this.highestPeakToday !== undefined ? list.push(this.highestPeakToday) : null

                return list
            }

            /** @returns {PriceHistory | undefined} */
            get closestPeakToToday() {
                const peaksBeforeToday = this.peakOnlyProgressionOrder.filter((item) => item.epochDate < this.todaysDateMidnight)
                if (peaksBeforeToday.length === 0) {
                    return undefined
                }
                return peaksBeforeToday.at(peaksBeforeToday.length - 1)
            }

            get closestHighestPeak() {
                // Have a recent position info to make it very accurate regardless of implementation

                return this.findOptimalClosestHighestPeak()
            }

            get peakValleyBeforeToday() {
                return this.peakValleyProgressionOrder.filter((item) => item.epochDate < this.todaysDateMidnight)
            }

            get peakValleyToday() {
                return this.peakValleyProgressionOrder.filter((item) => item.epochDate > this.todaysDateMidnight)
            }

            /** @returns {boolean} */
            get onlyPrecisionFlagOnCurrentPrice() {
                return this._currentPrice.flags.includes(PriceAnalysis.TRADING_FLAGS.PRECISION) 
                    && !this._currentPrice.flags.includes(PriceAnalysis.TRADING_FLAGS.REGULAR)
            }

            get currentPositionIn() {
                return this._currentPosition.position === PriceAnalysis.IN
            }

            get currentPositionOut() {
                return this._currentPosition.position === PriceAnalysis.OUT
            }

            get profitChunkPrice() {
                if (this._currentPosition.profitChunkPrice === undefined) {
                    return this._currentPosition.price
                }

                return this._currentPosition.profitChunkPrice
            }

            get profitChunkPriceToCurrentPriceDelta() {
                return Vision.percentageDelta(this.profitChunkPrice, this._currentPrice.price, true)
            }

            /** @returns {boolean} */
            get isRunAwayFromOpeningPrice() {
                return false

                const dateStamp = PriceAnalysis.dateStringFormat(Date.now(), 'YMD')
                if (!window.idaStockVision.cache.has('isRunAwayFromOpeningPrice')) {
                    window.idaStockVision.cache.set('isRunAwayFromOpeningPrice', new Map())
                }
                if (PriceAnalysis.isTinyProfitPursuit(this._code) && window.idaStockVision.priceStore.precisionTimeIntervalsToday.hasOwnProperty(this._code)) {
                    if (window.idaStockVision.cache.has('isRunAwayFromOpeningPrice') 
                        && window.idaStockVision.cache.get('isRunAwayFromOpeningPrice').has(dateStamp)
                    ) {
                        return window.idaStockVision.cache.get('isRunAwayFromOpeningPrice').get(dateStamp)

                    }
                    const [hour, minute] = PriceAnalysis.tinyStartTime(this._isCrypto)
                    const startTime = `${hour}:${minute}`
                    const currentPrices = window.idaStockVision.priceStore.precisionTimeIntervalsToday[this._code].get(startTime)?.currentPrices
                    // sometimes the array will be genuinely empty at the startTime.
                    // the last price in the array is most likely the close price of that minute based on observation
                    const lastCurrentPrice = Array.isArray(currentPrices) && currentPrices.length > 0 ? currentPrices.at(-1) : undefined
                    const runAwayDelta = window.idaStockVision.settings[this._code].tinyRunAwayDeltaThreshold
                    if (lastCurrentPrice === undefined || window.idaStockVision.priceStore.marketHighLowRange.low === undefined) {
                        return false
                    }
                    
                    const result =  window.idaStockVision.priceStore.marketHighLowRange.low.epochDate < lastCurrentPrice.epochDate 
                        && Vision.percentageDelta(window.idaStockVision.priceStore.marketHighLowRange.low.price, lastCurrentPrice.price, true) >= runAwayDelta
                    
                    window.idaStockVision.cache.get('isRunAwayFromOpeningPrice').set(dateStamp, result)
                    return result
                }

                return false
            }

            get precisionIntervalValues() {
                return Array.from(window.idaStockVision.priceStore.precisionTimeIntervalsToday[this._code].values())
            }

            get isCurrentPositionStuck() {
                const isStuckMaxPeak = this.findAnchorPeak(true)
                if (this._currentPosition === undefined
                    || this._currentPrice === undefined
                    || this._exitThreshold === undefined
                    || this._currentPosition.position !== PriceAnalysis.IN 
                    || !this.dateExistsForCurrrentPosition
                    || typeof this._currentPosition.price !== 'number'
                    || isStuckMaxPeak === undefined
                ) {
                    return false
                }
                
                const stuckThreshold = 1 // 100%
                const stuckFromExitThreshold = this._exitThreshold*stuckThreshold
                const stuckFromExitThresholdPrice = PriceAnalysis.percentageFinalAmount(isStuckMaxPeak.price, stuckFromExitThreshold, true)
                const isCurrentPriceLessThanStuckFromExitThresholdPrice = this._currentPrice.price <= stuckFromExitThresholdPrice
                /* commented out this block as it is indeed causing us to get out just as we entered and not worth the loss saving we get while loosing out on a real profit upward path
                if (this.onlyPrecisionFlagOnCurrentPrice) {
                    isCurrentPriceLessThanStuckFromExitThresholdPrice =
                        numberIsWithinOneDirectionalRange(stuckFromExitThresholdPrice, this._currentPrice.price, 0.06, false)
                } */

                // Goal is to have the right amount of loss threshold to give us enough room for having more long term wins than losses
                const positionIsStuck = isCurrentPriceLessThanStuckFromExitThresholdPrice
                
                return positionIsStuck

            }

            todaysPeakValleySnapshot() {
                // TO-DO refactor to consume data history to return snapshot
                // since peak and valley alternate in pattern they will always be side by side in progression order
                const openPeakValley = this.peakValleyToday.slice(0, 2)
                const closePeakValley = this.peakValleyToday.slice(-2, undefined)
                const lastTenInBetweenPeakValleys = this.peakValleyToday.slice(-2*6, -2) // results in 10 data points (-12 + 2)
                /* Nice to have the deepest valley before the end of the day when the lowest valley
                    of the day comes before the highest peak of the day (steep slope price increase edge case) */
                const lowestValleyAfterHighestPeakToday = []
                if (this.highestPeakToday !== undefined 
                    && this.lowestValleyToday !== undefined
                    && this.highestPeakToday.epochDate > this.lowestValleyToday.epochDate
                ) {
                    const valleysAfterHighestPeakToday = this.valleyOnlyProgressionOrder
                        .filter((item) => item.epochDate > this.highestPeakToday.epochDate)
                    if (valleysAfterHighestPeakToday.length > 0) {
                        const valleyPrices = valleysAfterHighestPeakToday.map((valley) => valley.price)
                        const minPrice = Math.min(...valleyPrices)
                        const minPriceIndex = valleyPrices.lastIndexOf(minPrice)

                        lowestValleyAfterHighestPeakToday.push(valleysAfterHighestPeakToday.at(minPriceIndex))
                    }
                }

                return Array.from(this.highestPeakAndLowestValleyToday)
                    .concat(openPeakValley,lowestValleyAfterHighestPeakToday,closePeakValley,lastTenInBetweenPeakValleys)
            }

            targetedProfitAcquired(code) {
                // do not get greedy too much risk getting in at the top for tiny code
                const profitThreshold = this.isRunAwayFromOpeningPrice ? 0.2 : window.idaStockVision.settings[code].profitThreshold
                if (typeof profitThreshold !== 'number' 
                    || this._currentPosition === undefined 
                    || this._currentPosition.position !== PriceAnalysis.IN
                    || !this.dateExistsForCurrrentPosition
                ) {
                    return false
                }

                return Vision.percentageDelta(this._currentPosition.price, this._currentPrice.price, true) >= profitThreshold
            }

            /**
             * 
             * @param {string} code
             * @returns {boolean}
             */
            targetedLossAcquired(code) {
                const lossThreshold = window.idaStockVision.settings[code].lossThreshold
                const timeToTakeLoss = new Date().setHours(15,35,0,0)
                const intraTimeToTakeLoss = new Date().setHours(10,0,0,0)
                const intraTimeToNotTakeLoss = new Date().setHours(...PriceAnalysis.tinyExitTime(false)[1],0)
                const isTinyCodeOnly = PriceAnalysis.isTinyProfitPursuit(this._code)
                const isIntraCodeOnly = PriceAnalysis.isIntraProfitPursuit(this._code)
                const isNotTinyTimeToTakeLoss = isTinyCodeOnly && this._currentPrice.epochDate < timeToTakeLoss
                const isNotIntraTimeToTakeLoss = isIntraCodeOnly && (this._currentPrice.epochDate < intraTimeToTakeLoss || this._currentPrice.epochDate >= intraTimeToNotTakeLoss)
                // const currentTinyPositionToLowestPointSlope = isTinyCode ? this.priceSlope(this._currentPosition, this.lowestPriceOfTheDay) : undefined
                // const slopeIsNotNegative = currentTinyPositionToLowestPointSlope === undefined || currentTinyPositionToLowestPointSlope?.negative === false
                if (typeof lossThreshold !== 'number' 
                    || this._currentPosition === undefined 
                    || this._currentPosition.position !== PriceAnalysis.IN
                    || !this.dateExistsForCurrrentPosition
                    || isNotTinyTimeToTakeLoss
                    || isNotIntraTimeToTakeLoss
                    // || isNotTinyTimeToTakeLoss && slopeIsNotNegative
                ) {
                    return false
                }

                return Vision.percentageDelta(this._currentPosition.price, this._currentPrice.price, true) <= -1 * lossThreshold
            }

            /**
             * 
             * @param {string} code 
             * @param {number} currentHour 
             * @returns {boolean}
             */
            targetedChunkProfitAcquired(code, currentHour) {
                const profitChunkThreshold = window.idaStockVision.settings[code].profitChunkThreshold
                if (typeof profitChunkThreshold !== 'number' 
                    || this._currentPosition === undefined 
                    || this._currentPosition.position !== PriceAnalysis.IN
                    || !this.dateExistsForCurrrentPosition
                    // || PriceAnalysis.isTinyProfitPursuit(this._code) &&  Number.isFinite(currentHour) && currentHour < 15
                ) {
                    return false
                }

                return this.profitChunkPriceToCurrentPriceDelta >= profitChunkThreshold
            }

            /**
             *  
             * @param {number} mutationEpochDate 
             * @param {boolean} ignorePosition 
             * @returns {boolean}
             */
            exitByTradingEndTime(mutationEpochDate, ignorePosition = false) {
                if (!PriceAnalysis.isTinyOrIntraProfitPursuit(this._code)
                    || mutationEpochDate === undefined 
                    || this._currentPosition === undefined 
                    || !ignorePosition && this._currentPosition.position !== PriceAnalysis.IN
                ) {
                    return false
                }
                
                const [exitRangeStart, exitRangeEnd] = PriceAnalysis.tinyExitTime(this._isCrypto)

                if (PriceAnalysis.isTinyProfitPursuit(this._code)) {
                    const exitDate = new Date().setHours(...exitRangeStart,0)
                    const morningExitDate = new Date().setHours(...PriceAnalysis.tinyStartTime(this._isCrypto),0)
                    return mutationEpochDate >= exitDate || mutationEpochDate <= morningExitDate
                }

                if (PriceAnalysis.isIntraProfitPursuit(this._code)) {
                    if (!this.currentPositionToCurrentPrice.positive) {
                        return false
                    }
                    const firstExitDate = new Date().setHours(...exitRangeStart,0)
                    const lastExitDate = new Date().setHours(...exitRangeEnd,0)
                    return mutationEpochDate >= firstExitDate && mutationEpochDate <= lastExitDate
                }
            }
            /**
             *  
             * @param {number} mutationEpochDate 
             * @param {boolean} ignorePosition 
             * @returns {boolean}
             */
            enterAfterTradingEndTime(mutationEpochDate, ignorePosition = false) {
                if (!PriceAnalysis.isIntraProfitPursuit(this._code)
                    || mutationEpochDate === undefined 
                    || this._currentPosition === undefined 
                    || !ignorePosition && this._currentPosition.position !== PriceAnalysis.OUT
                ) {
                    return false
                }
                
                const [exitRangeStart, exitRangeEnd] = PriceAnalysis.tinyExitTime(this._isCrypto)

                
                const lastExitDate = new Date().setHours(...exitRangeEnd,0)
                return mutationEpochDate > lastExitDate
            }

            /**
             *  
             * @param {number} mutationEpochDate 
             * @returns {boolean}
             */
            intraTargetedThresholdMet(mutationEpochDate) {
                const [exitRangeStart, exitRangeEnd] = PriceAnalysis.tinyExitTime(this._isCrypto)
                const intraStartTime = new Date().setHours(...PriceAnalysis.tinyStartTime(this._isCrypto))
                const firstExitDate = new Date().setHours(...exitRangeStart,0)
                const marketHighLowRange = window.idaStockVision.priceStore.marketHighLowRange

                if (!PriceAnalysis.isIntraProfitPursuit(this._code)
                    || mutationEpochDate === undefined 
                    || this._currentPosition === undefined 
                    || this._currentPosition.position !== PriceAnalysis.IN
                    || mutationEpochDate > firstExitDate
                    || mutationEpochDate <= intraStartTime
                ) {
                    return false
                }

                const distance = Vision.intraCurrentPriceDistanceFromLow(
                    marketHighLowRange.low.price,
                    marketHighLowRange.high.price,
                    this._currentPrice.price
                )

                // debugger
                return (distance >= 0.6 || distance < 0.1) && this.currentPositionToCurrentPrice.positive
                
            }

            /** 
             * @param {boolean} isStuckCheck
             * @returns {PriceHistory | undefined}
             */
            findAnchorPeak(isStuckCheck = false) {
                // filter peaks between recentPosition & currentPrice dates
                // search for highest peak
                // from highest peak make sure negative slope between peak and current price
                // from recentPosition price make sure positive slope between it and current price
                // logic not met do nothing and keep watching
                // Note: current position date & price are needed for this function to work
                if (this._currentPosition === undefined || this._currentPosition.position !== PriceAnalysis.IN || !this.dateExistsForCurrrentPosition) {
                    return
                }

                /* concat current position to the peaks since we will have entry after an anchor
                with precision interval and need to calculate exit/stuck state from that point as well  */
                const peaks = this.peakOnlyProgressionOrder
                    .filter((item) => (this.dateIsGreaterThanOrEqual(item.epochDate, this._currentPosition.epochDate) && item.epochDate < this._currentPrice.epochDate))
                    .concat({type: PriceAnalysis.PEAK, flags: [this._priceTradingInterval], ...this._currentPosition})
                const prices = peaks.map((item) => item.price)
                const maxPrice = Math.max(...prices)
                const maxPriceIndex = prices.lastIndexOf(maxPrice)
                const maxPeak = peaks.at(maxPriceIndex)
                const slopeOfCurrentPriceFromPeak = this.priceSlope(maxPeak, this._currentPrice)
                const slopeOfCurrentPriceFromRecentPosition = this.priceSlope(this._currentPosition, this._currentPrice)
                if (isStuckCheck === true 
                    && slopeOfCurrentPriceFromPeak !== undefined 
                    && slopeOfCurrentPriceFromRecentPosition !== undefined 
                    // we do not want precision interval getting us into a stuck state prematurely
                    && this._currentPrice.flags.includes(PriceAnalysis.TRADING_FLAGS.REGULAR)
                    && slopeOfCurrentPriceFromPeak.negative 
                    && slopeOfCurrentPriceFromRecentPosition.negative
                ) {
                    return maxPeak
                }

                if (isStuckCheck === false 
                    && slopeOfCurrentPriceFromPeak !== undefined 
                    && slopeOfCurrentPriceFromRecentPosition !== undefined 
                    && slopeOfCurrentPriceFromPeak.negative 
                    && slopeOfCurrentPriceFromRecentPosition.positive
                ) {
                    return maxPeak
                }

                return

            }

            get openPriceToCurrentPriceIsUpward() {
                // TO-DO add tiny code logic so it applies to only tiny profit pursuit
                return Vision.percentageDelta(window.idaStockVision.priceStore.openPrice?.price, this._currentPrice.price, true) >= 0
            }

            get isHighRiskAndTinyPursuit() {
                return PriceAnalysis.isTinyProfitPursuit(this._code)
                    && (window.idaStockVision.priceStore.isUpwardTrendDayToDay === false || this.openPriceToCurrentPriceIsUpward === false)
            }

            get lowestPriceOfTheDay() {
                // TO-DO in priceStore setter create a price history and push into peakvalleyhistory to persist across the day
                // especially when we have to rebuild the tiny code for any reason
                const low = window.idaStockVision.priceStore.marketHighLowRange.low
                const executedLows = window.idaStockVision.priceStore.marketHighLowRange.executedLows
                return executedLows instanceof Map && !executedLows.get(this._code).has(low.price) ? low : undefined
            }

            get lowToCurrentPositionDelta() {
                // move to price analysis for specific code usage
                if (Number.isFinite(this.lowestPriceOfTheDay?.price) && Number.isFinite(this._currentPosition?.price)) {
                    return Vision.percentageDelta(this.lowestPriceOfTheDay.price, this._currentPosition.price)
                }
                return undefined
            }

            /**
             * @returns {{positive: boolean; delta: number;}}
             */
            get currentPositionToCurrentPrice() {
                const delta = Vision.percentageDelta(this._currentPosition.price, this._currentPrice.price, true)
                const positive = delta > 0
                return {positive, delta}
            }

            /** @returns {PriceHistory | undefined} */
            findAnchorValley() {
                // find closest highest peak
                // from closest highest peak date search for deepest valley
                // from deepest valley make sure positive slope between valley price and current price
                // logic not met do nothing and keep watching
                                    
                if (this._currentPosition === undefined 
                    || this._currentPosition.position !== PriceAnalysis.OUT 
                    || PriceAnalysis.isTinyProfitPursuit(this._code) === false && this.closestHighestPeak === undefined
                ) {
                    return
                }
                const currentPositionDate = this.dateExistsForCurrrentPosition ? this._currentPosition.epochDate : this.closestHighestPeak.epochDate
                /** @type {PriceHistory[]} */
                let valleysFromClosestHighestPeak = []

                switch(true) {
                    case PriceAnalysis.isTinyProfitPursuit(this._code):
                        if (this.lowestPriceOfTheDay !== undefined) {
                            const lowestPriceOfTheDayAnchor = {...this.lowestPriceOfTheDay, flags: [this._priceTradingInterval], type: PriceAnalysis.VALLEY}
                            const lowestPriceOfDayAnchorHasPrecedingPeaks = this.tinyHasPrecedingPeakFromAnchorValley(lowestPriceOfTheDayAnchor)
                            const postStartTimePrecisionLow = window.idaStockVision.priceStore.marketHighLowRange.postStartTimePrecisionLow
                            if (postStartTimePrecisionLow !== undefined && lowestPriceOfDayAnchorHasPrecedingPeaks === true) {
                                valleysFromClosestHighestPeak.push({...postStartTimePrecisionLow, flags: [this._priceTradingInterval], type: PriceAnalysis.VALLEY})
                            } else {
                                valleysFromClosestHighestPeak.push(lowestPriceOfTheDayAnchor)
                            }
                        }
                        break
                    default:
                        valleysFromClosestHighestPeak = this.valleyOnlyProgressionOrder.filter((item) => {
                            return (item.epochDate > this.closestHighestPeak.epochDate) && this.dateIsGreaterThanOrEqual(item.epochDate, currentPositionDate)
                        })

                }

                const prices = valleysFromClosestHighestPeak.map((item) => item.price)
                const lowestPrice = Math.min(...prices)
                const lowestPriceIndex = prices.lastIndexOf(lowestPrice)
                const lowestValley = lowestPriceIndex !== -1 ? valleysFromClosestHighestPeak.at(lowestPriceIndex) : undefined
                const slopeOfCurrentPriceFromLowestValley = this.priceSlope(lowestValley, this._currentPrice)
                if (slopeOfCurrentPriceFromLowestValley !== undefined && slopeOfCurrentPriceFromLowestValley.positive) {
                    return lowestValley
                }

                return undefined

            }

            /** @returns {PriceHistory | undefined} */
            findAnchor() {
                if (this._currentPosition.position === PriceAnalysis.IN) {
                    return this.findAnchorPeak()
                }

                return this.findAnchorValley()
            }

            /** @param {string} dateISOString 
            *   @returns {number | undefined}
            */
            transformDateToEpochMiliseconds(dateISOString) {
                /* Make sure that you append stock market closing hour and ISO format [T00:00:00]
                for non ISO format dates so parse method uses local timezone automatically
                https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date#date_time_string_format */
                if (dateISOString !== undefined || dateISOString !== '') {
                    return Date.parse(dateISOString)
                }

                return undefined
            }

            /**
             * @description Should have the same result regardless of the order of parameters
             * @param {Price} anchorPrice 
             * @param {Price} currentPrice 
             * @returns {{value: number; positive: boolean; negative: boolean;} | undefined}
             */
            priceSlope(anchorPrice, currentPrice) {
                if ([anchorPrice, currentPrice].some((item) => item === undefined)) {
                    return
                }
                const priceDifference = currentPrice.price - anchorPrice.price
                const dateDifference = currentPrice.epochDate - anchorPrice.epochDate
                const slope = priceDifference/dateDifference
                const direction = Math.sign(slope)

                return {value: slope, positive: direction > 0, negative: direction < 0}
            }

            /** @returns {PriceHistory | undefined} */
            findOptimalClosestHighestPeak() {
                // ignoring the current day look back from previous days to midnight of current day
                // use up to 10 business days
                // Note: volatile stocks might need lower max days lookback and vice versa
                // each max price for each past day range gets a point
                // the max price with the highest point we use (in edge case of multiple highest point we use the first one)

                /**
                 * 
                 * @param {number} dayToDeductFromInMiliSeconds 
                 * @param {number} daysToDeduct 
                 * @param {boolean} isCrypto 
                 * @returns {number}
                 */
                const shiftDateFromWeekend = (dayToDeductFromInMiliSeconds, daysToDeduct, isCrypto) => {
                    const twentyFourHoursInMiliSeconds = 1000*60*60*24
                    let correctionModifier = 0
                    let deductionDate = new Date(dayToDeductFromInMiliSeconds - (twentyFourHoursInMiliSeconds*daysToDeduct))
                    if (!isCrypto) {
                        switch(deductionDate.getDay()) {
                            case 0:
                                //sunday
                                correctionModifier = 2
                                break
                            case 6:
                                //saturday
                                correctionModifier = 2
                                break
                            default:
                        }
                    }

                    // Make sure that the next date shift feeds off the output of this function to be in proper order
                    return dayToDeductFromInMiliSeconds - (twentyFourHoursInMiliSeconds*(daysToDeduct + correctionModifier))
                }

                const businessDaysToLookBackTo = 9 // 10 business days => 2 weeks
                const daysAsList = [this.todaysDateMidnight]
                for (let i=0; i < businessDaysToLookBackTo; i++) {
                    const yesterday =  shiftDateFromWeekend(daysAsList[i], 1, this._isCrypto)
                    daysAsList.push(yesterday)
                }
                const peakList = this.peakOnlyProgressionOrder
                const todaysPeakIsCurrentPrice = this.highestPeakToday
                    ? Math.floor(this._currentPrice.price) === Math.floor(this.highestPeakToday.price)
                    : false
                const daysToProcess = daysAsList
                if (true) {
                    // remove today for more accurate valley anchor in edge case
                    daysToProcess.splice(0,1)
                }

                /** @type {Map<number,number>} */
                let tracker = new Map()
                // console.log(daysToProcess)
                daysToProcess.forEach((day, index) => {
                    /** @type {Map<number,number>} */
                    let basket = new Map()
                    // Ignore today peaks to take advantage of steap slope increase in price
                    peakList.filter((item) => item.epochDate > day && item.epochDate < this.todaysDateMidnight)
                        .forEach((item) => basket.set(item.price, item.epochDate))
                    if (basket.size > 0) {
                        const prices = Array.from(basket.keys())
                        const maxPrice = Math.max(...prices)
                        const peakDateToTrack = basket.get(maxPrice)
                        if (tracker.has(peakDateToTrack)) {
                            let value = tracker.get(peakDateToTrack)
                            value += 1
                            tracker.set(peakDateToTrack, value)
                            return
                        }
                        tracker.set(peakDateToTrack, 1)
                    }
                    
                })
                if (tracker.size > 0) {
                    const trackerDates = Array.from(tracker.keys())
                    const trackerPoints = Array.from(tracker.values())
                    const maxTrackerPoints = Math.max(...trackerPoints)
                    const maxTrackerPointsIndex = trackerPoints.indexOf(maxTrackerPoints)
                    const dateToUse = trackerDates.at(maxTrackerPointsIndex)
                    const peakToUse = peakList.find((peak) => peak.epochDate === dateToUse)
                    return peakToUse
                }

                return
            }

            /**
             * 
             * @param {number} leftEpochDate 
             * @param {number} rightEpochDate 
             * @param {boolean} forceEqualMinute 
             * @returns {boolean}
             */
            dateIsGreaterThanOrEqual(leftEpochDate, rightEpochDate, forceEqualMinute = true, reverse = false) {
                // force equal minute only in situations where needed logic wise
                if (!([leftEpochDate, rightEpochDate].every(i => typeof i === 'number'))) {
                    throw new Error('need all dates as epoch date number')
                }

                const defaultLogic = leftEpochDate >= rightEpochDate
                const reverserDefaultLogic = leftEpochDate <= rightEpochDate

                if (forceEqualMinute) {
                    const leftDateAtExactMinute = new Date(leftEpochDate).setSeconds(0,0)
                    const rightDateAtExactMinute = new Date(rightEpochDate).setSeconds(0,0)

                    if (reverse) {
                        return reverserDefaultLogic || leftDateAtExactMinute === rightDateAtExactMinute
                    }
                    return defaultLogic || leftDateAtExactMinute === rightDateAtExactMinute
                }

                if (reverse) {
                    return reverserDefaultLogic
                }

                return defaultLogic 
            }

            /**
             * 
             * @param {PriceHistory[]} onlyPeaks 
             * @returns {boolean | undefined}
             */
            downwardVolatility(onlyPeaks = this.peakOnlyProgressionOrder) {
                // make sure it is deep cloned so we do not overwrite a peak type to valley type carelessly
                // reverse the array to easily loop from the top
                // the second result of a peak should break out of the loop and return outcome of slope calculation
                if (PriceAnalysis.isTinyOrIntraProfitPursuit(this._code)) {
                    return undefined
                }
                let onlyPeaksCloned = [...onlyPeaks]
                onlyPeaksCloned.reverse()
                const removeDuplicates = new Map()
                onlyPeaksCloned.forEach((peak) => removeDuplicates.set(peak.epochDate, peak))
                onlyPeaksCloned = Array.from(removeDuplicates.values())
                // console.log(onlyPeaksCloned)
                const mostRecentPeak = onlyPeaksCloned.at(0)
                const aggregateValley = []
                const aggregatePeak = []
                let brokeOutOfLoop = false

                for(let i = 0; i < onlyPeaksCloned.length; i++) {
                    const current = onlyPeaksCloned[i + 2]
                    const last = onlyPeaksCloned[i + 1]
                    const previousLast = onlyPeaksCloned[i + 0]
                    const outcome = PriceAnalysis.peakValleyDetection(current, last, previousLast)

                    if (outcome !== undefined && outcome.type === PriceAnalysis.VALLEY) {
                        aggregateValley.push(outcome)
                    }

                    if (outcome !== undefined && outcome.type === PriceAnalysis.PEAK) {
                        aggregatePeak.push(outcome)
                    }

                    if (aggregatePeak.length === 2 && aggregateValley.length >= 1 
                        && aggregatePeak.at(-1).epochDate < aggregatePeak.at(0).epochDate
                    ) {
                        // its possible that we run out of data points without breaking out of loop 
                        brokeOutOfLoop = true
                        break
                    }
                }

                if (brokeOutOfLoop === true && aggregatePeak.at(-1) !== undefined && aggregatePeak.at(-1).type === PriceAnalysis.PEAK) {
                    const slope = this.priceSlope(aggregatePeak.at(-1), mostRecentPeak)
                    if (slope !== undefined) {
                        // console.log(aggregatePeak.at(-1), aggregatePeak.at(0), slope)
                        return slope.negative || slope.value === 0
                    }
                }

                return undefined

            }

            /**
             * 
             * @param {string} code 
             * @returns {boolean}
             */
            profitLossThresholdsExist(code) {
                const profitThresholdExists = typeof window.idaStockVision.settings[code].profitThreshold === 'number'
                const lossThresholdExists = typeof window.idaStockVision.settings[code].lossThreshold === 'number'

                return profitThresholdExists && lossThresholdExists
            }

            /**
             * 
             * @param {PriceHistory} anchorValley 
             * @returns {boolean}
             */
            tinyHasPrecedingPeakFromAnchorValley(anchorValley) {
                if (!PriceAnalysis.isTinyProfitPursuit(this._code) || this.isRunAwayFromOpeningPrice || anchorValley === undefined) {
                    return false
                }

                const currentHourMinuteEpochTime = new Date(this._currentPrice.date).setSeconds(0,0)
                const projectedEntryPrice = PriceAnalysis.percentageFinalAmount(anchorValley.price, this._entryThreshold)
                const precisionIntervalsClosingPricesFromAnchorValleyGreaterThanProjectedEntryPrice = this.precisionIntervalValues
                    .filter(item => {
                        return item.epochDate > anchorValley.epochDate 
                            && item.epochDate < currentHourMinuteEpochTime
                            && item.lastCurrentPrice > projectedEntryPrice
                    })
                
                return precisionIntervalsClosingPricesFromAnchorValleyGreaterThanProjectedEntryPrice.length > 0
            }

            /**
             * 
             * @param {PriceHistory[]} onlyPeaks 
             * @param {number} [fromEpochDate] 
             * @param {number} [toEpochDate] 
             * @param {number} [deltaUpOutlier]
             * @param {number} [deltaDownOutlier] 
             * @param {number} [entrySimulation] 
             * @param {number} [exitSimulation] 
             * @param {number} [profitObservedSimulation] 
             * @returns 
             */
            static statistics(onlyPeaks, fromEpochDate = 0, toEpochDate = Infinity, deltaUpOutlier, deltaDownOutlier, entrySimulation, exitSimulation, profitObservedSimulation) {
                // we want to know the min, max, median, average and ?mode
                // use output for defining entry, exit, profit & loss thresholds
                // create cumulative peak/valley records
                // then use valley and following peaks to create analysis buckets to be processed
                // https://www.investopedia.com/terms/s/standarddeviation.asp

                let onlyPeaksCloned = [...onlyPeaks]
                const intervalFlags = onlyPeaksCloned[0].flags
                const removeDuplicates = new Map()
                const toEpochDateEndOfDay = toEpochDate !== Infinity 
                    ? new Date(toEpochDate).setHours(...PriceAnalysis.tradingEndTime())
                    : Infinity
                onlyPeaksCloned.filter((peak) => fromEpochDate <= peak.epochDate && toEpochDateEndOfDay >= peak.epochDate)
                    .forEach((peak) => removeDuplicates.set(peak.epochDate, peak))
                onlyPeaksCloned = Array.from(removeDuplicates.values())
                // console.log(onlyPeaksCloned)
                const mostRecentPeak = onlyPeaksCloned.at(0)
                 /** @type {PriceHistory[]}*/
                const aggregateValley = []
                 /** @type {PriceHistory[]}*/
                const aggregatePeak = []
                 /** @type {[number, number, number, number, number, string, string][]}*/
                const rows = []
                const result = {}
                /** This is the non-localized peak/valley movement that has the complete profits and losses that happen */
                const cumulativeFlow = []
                let previousLastSinceNoOutcome
                let passedSanityInspection = true

                for(let i = 0; i < onlyPeaksCloned.length; i++) {
                    const current = onlyPeaksCloned[i + 2]
                    const last = onlyPeaksCloned[i + 1]
                    const previousLast = previousLastSinceNoOutcome !== undefined ? previousLastSinceNoOutcome : onlyPeaksCloned[i + 0]
                    const outcome = PriceAnalysis.peakValleyDetection(current, last, previousLast)
                    if (outcome !== undefined) {
                        outcome.flags.push(...intervalFlags)
                    }

                    if (outcome !== undefined && outcome.type === PriceAnalysis.VALLEY) {
                        aggregateValley.push(outcome)
                        cumulativeFlow.push(outcome)
                        previousLastSinceNoOutcome = undefined
                    }

                    if (outcome !== undefined && outcome.type === PriceAnalysis.PEAK) {
                        aggregatePeak.push(outcome)
                        cumulativeFlow.push(outcome)
                        previousLastSinceNoOutcome = undefined
                    }

                    if (aggregatePeak.length === 1 && aggregateValley.length === 0) {
                        // situation where we start off with a peak since we need corresponding valley
                        aggregateValley.push(undefined)
                    }

                    if ([current?.price, last?.price, previousLast?.price].every(i => Number.isFinite(i)) && outcome === undefined) {
                        // we do not want localized peaks/valleys but the true peak/valley shape as the price flows
                        // for better/accurate analysis and simulations
                        previousLastSinceNoOutcome = previousLast
                    }

                    // console.assert(outcome !== undefined, 'The value is undefined bro')
                }

                cumulativeFlow.forEach((item, index) => {
                    const previousItem = cumulativeFlow[index - 1]
                    if (item.type === PriceAnalysis.VALLEY) {
                        return
                    }

                    const dateFormat = 'h:m D/M'
                    const valley = previousItem ? previousItem.price : undefined
                    const valleyDate = previousItem ? PriceAnalysis.dateStringFormat(previousItem.epochDate, dateFormat) : undefined
                    const peak = item.price
                    const peakDate = PriceAnalysis.dateStringFormat(item.epochDate, dateFormat)
                    const previousPeak = cumulativeFlow[index - 2] !== undefined ? cumulativeFlow[index - 2].price : undefined
                    let deltaUp = Vision.percentageDelta(valley, peak)
                    deltaUp = (deltaUpOutlier !== undefined && deltaUp >= deltaUpOutlier) ? NaN : deltaUp
                    let deltaDown = previousPeak !== undefined ? Vision.percentageDelta(previousPeak, valley) : undefined
                    deltaDown = (deltaDownOutlier !== undefined && deltaDown >= deltaDownOutlier) ? NaN : deltaDown
                    const profit = (entrySimulation && exitSimulation) && entrySimulation < deltaUp 
                        ? profitObservedSimulation > 0 && deltaUp >= (entrySimulation + profitObservedSimulation - entrySimulation)
                            ? profitObservedSimulation - entrySimulation 
                            : Vision.percentageDelta(PriceAnalysis.percentageFinalAmount(valley, entrySimulation), PriceAnalysis.percentageFinalAmount(peak, exitSimulation, true), true)
                        : 0
                    if (passedSanityInspection === true) {
                        let peakValleyInspection = true
                        let dateInspection = true
                        let previousItemAnchorTypeIsValley = true
                        if (Number.isFinite(valley) && Number.isFinite(peak)) {
                            peakValleyInspection = peak > valley
                        }
                        if (Number.isFinite(previousItem?.epochDate) && Number.isFinite(item?.epochDate)) {
                            dateInspection = item.epochDate > previousItem.epochDate
                        }
                        if (previousItem !== undefined) {
                            previousItemAnchorTypeIsValley = previousItem.type === PriceAnalysis.VALLEY
                        }
                        passedSanityInspection = peakValleyInspection && dateInspection && previousItemAnchorTypeIsValley
                        console.assert(passedSanityInspection === true, `${index} index failed sanity inspection`)
                    }
                    

                    rows.push([valley, peak, deltaUp, deltaDown, profit, valleyDate, peakDate])
                })

                const upScatterPlot = rows.map(i => i[2]).filter(j => Number.isFinite(j)).sort((a,b) => a - b).map(i => Number(i.toFixed(2)))
                const downScatterPlot = rows.map(i => i[3]).filter(j => Number.isFinite(j)).sort((a,b) => a - b).map(i => Number(i.toFixed(2)))
                const totalProfit = rows.map(i => i[4]).filter(j => Number.isFinite(j)).reduce((previous, current) => previous + current, 0)

                result.up = {
                    scatterPlot: upScatterPlot,
                    min: Math.min(...upScatterPlot),
                    max: Math.max(...upScatterPlot),
                    average: upScatterPlot.reduce((previous, current) => previous + current, 0) / upScatterPlot.length,
                    median: upScatterPlot.at(Math.round((upScatterPlot.length/2) - 1)),
                    totalProfit
                }

                result.down = {
                    scatterPlot: downScatterPlot,
                    min: Math.min(...downScatterPlot) * -1,
                    max: Math.max(...downScatterPlot) * -1,
                    average: (downScatterPlot.reduce((previous, current) => previous + current, 0) / downScatterPlot.length) * -1,
                    median: downScatterPlot.at(Math.round((downScatterPlot.length/2) - 1)) * -1
                }

                result.up.skewnessTail = result.up.average > result.up.median ? 'right' : 'left'
                result.up.standardDeviation = Math.sqrt(upScatterPlot.map(i => Math.pow(i - result.up.average, 2)).reduce((previous, current) => previous + current, 0) / (upScatterPlot.length - 1))
                result.up.mode = PriceAnalysis.mode(upScatterPlot, result.up.min, result.up.max)
                
                result.down.standardDeviation = Math.sqrt(downScatterPlot.map(i => Math.pow(i - result.down.average, 2)).reduce((previous, current) => previous + current, 0) / (downScatterPlot.length - 1))
                result.down.skewnessTail = result.down.average > result.down.median ? 'right' : 'left'
                result.down.mode = PriceAnalysis.mode(downScatterPlot, result.down.min, result.down.max, undefined, true)

                aggregatePeak.sort((a,b) => b.price - a.price)
                aggregateValley.sort((a,b) => a.price - b.price)
                const highestPeaks = aggregatePeak.slice(0,5)
                const lowestPeaks = aggregateValley.slice(0,5)
                /** @type {CodeBackendSettings} */
                const settings = {
                    tradingInterval: undefined,
                    precisionInterval: undefined,
                    autoEntry: undefined,
                    autoEntryMultiplier: undefined,
                    autoExit: undefined,
                    manualEntry: undefined,
                    manualExit: undefined,
                    profit: undefined,
                    loss: undefined,
                    leaveProfitBehind: undefined,
                }

                console.table(rows)
                console.table(cumulativeFlow,['date','price','type','flags'])
                console.table(result)

                return {highestPeaks, lowestPeaks, rows, result, passedSanityInspection, intervalFlags, settings, intervalFlow: onlyPeaksCloned}

            }

            /**
             * 
             * @param {string | string[]} rawData 
             * @param {number} minutesOrDayInterval 
             * @param {number} [daysOfMinutesToAnalyse] 
             * @param {boolean} [rawDataIsDailyInterval] 
             */
            static prepareForStatistics(rawData, minutesOrDayInterval = 5, daysOfMinutesToAnalyse, rawDataIsDailyInterval = false) {
                // copy paste raw data from nasdaq into the browser as a string literal https://www.nasdaq.com/market-activity/stocks/tsla/advanced-charting
                // TO-DO in separate method, use file system to get the file that has the raw data to use when rawData is undefined
                const completePriceHistoryFormat = []
                const completeIntervalData = []
                const stringToIgnore = 'Date'
                const intervalFlag = rawDataIsDailyInterval 
                    ? PriceAnalysis.REVERSED_TRADING_INTERVAL_SECONDS[minutesOrDayInterval * PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS]
                    : PriceAnalysis.REVERSED_TRADING_INTERVAL_SECONDS[minutesOrDayInterval * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS]
                /** @type {string[]} */
                let businessDaysOfTheYearIntervals
                let data = []
                if (Array.isArray(rawData)) {
                    rawData.forEach((item) => {
                        let bucket = item.trim().replaceAll('"', '').split('\n')
                        bucket = bucket.filter(item => !item.includes(stringToIgnore))
                        bucket.reverse()
                        data.push(...bucket)
                    })
                }
                if (typeof rawData === 'string') {
                    data = rawData.trim().replaceAll('"', '').split('\n')
                    data = data.filter(item => !item.includes(stringToIgnore))
                    data.reverse()
                }

                if (rawDataIsDailyInterval) {
                    const currrentYear = new Date().getFullYear()
                    const lastYearExists = !data[0].includes(currrentYear.toString())
                    const dateToConfirm = lastYearExists ? new Date(`12/30/${currrentYear - 1}`) : undefined
                    businessDaysOfTheYearIntervals = PriceAnalysis.confirmDateInMultipleDaysInterval(minutesOrDayInterval,dateToConfirm,undefined,6).businessDaysOfTheYearIntervals
                }
                
                const fullDayMinuteIntervalTotal = !rawDataIsDailyInterval ? 391 : data.length
                const remainder = !rawDataIsDailyInterval ? 1 : 0
                const days = daysOfMinutesToAnalyse !== undefined 
                    ? daysOfMinutesToAnalyse 
                    : data.length / fullDayMinuteIntervalTotal
                if (data.length % fullDayMinuteIntervalTotal !== 0) {
                    throw new Error('dataset is missing some data')
                }
                data.sort((a, b) => Date.parse(a.split(',')[0]) - Date.parse(b.split(',')[0]))

                for(let day = 0; day < days; day++) {
                    const intervalData = data.splice(0, fullDayMinuteIntervalTotal)
                        .filter((item, index) => {
                            if (rawDataIsDailyInterval) {
                                const itemDate = new Date(item.split(',')[0])
                                return businessDaysOfTheYearIntervals.includes(PriceAnalysis.dateStringFormat(itemDate, 'D/M/Y'))
                            }

                            return (index + 1) % minutesOrDayInterval === remainder
                        })
                    const priceHistoryFormat = intervalData.reduce((previous, current, index) => {
                        // we use open price by default in daily interval scenario since we observe it that way
                        const [date, price, ...rest] = current.split(',')
                        previous.push({
                            epochDate: Date.parse(date),
                            date: new Date(date).toISOString(),
                            price: Number(price),
                            type: 'peak',
                            flags: [intervalFlag],
                            volume: rest.at(-1),
                            percentageChange: index > 0 ? Vision.percentageDelta(previous[index - 1].price, Number(price), true) : NaN
                        })
                        return previous
                    }, [])
                    
                    completeIntervalData.push(...intervalData)
                    completePriceHistoryFormat.push(...priceHistoryFormat)
                }

                const priceChangeData = completePriceHistoryFormat.map(item => item.percentageChange).filter(item => Number.isFinite(item))
                const priceChangePositive = priceChangeData.filter(item => item >= 0)
                const priceChangeNegative = priceChangeData.filter(item => item < 0)
                const priceChangePositiveMean = PriceAnalysis.mean(priceChangePositive)
                const priceChangePositiveMedian = PriceAnalysis.median(priceChangePositive)
                const priceChangeNegativeMean = PriceAnalysis.mean(priceChangeNegative)
                const priceChangeNegativeMedian = PriceAnalysis.median(priceChangeNegative)
                const priceChangeMax = Math.max(...priceChangeData)
                const priceChangeMin = Math.min(...priceChangeData)

                return {
                    completeIntervalData,
                    completePriceHistoryFormat,
                    priceChangePositiveMean,
                    priceChangeNegativeMean,
                    priceChangePositiveMedian,
                    priceChangeNegativeMedian,
                    priceChangeMin,
                    priceChangeMax
                }
            }

            /**
             * 
             * @param {number[]} data 
             * @returns {number}
             */
            static mean(data) {
                const onlyNumbers = data.filter(item => Number.isFinite(item))
                const output = onlyNumbers.reduce((previous, current) => previous + current, 0) / onlyNumbers.length
                return output
            }

            /**
             * 
             * @param {number[]} data 
             * @returns {number}
             */
            static median(data) {
                const output = data.filter(item => Number.isFinite(item)).sort((a,b) => a - b)
                return output.at(Math.round((output.length/2) - 1))
            }

            /**
             * 
             * @param {number[]} data 
             * @param {number} rangeStart 
             * @param {number} rangeEnd 
             * @param {number} increment 
             * @param {boolean} includeNegativeSign 
             * @returns {{[key: string]: number} | {}}
             */
            static mode (data, rangeStart = 0, rangeEnd, increment = 0.5, includeNegativeSign = false) {
                const incrementLimit = 0.01
                const start = Math.floor(Math.abs(rangeStart))
                const end = Math.ceil(Math.abs(rangeEnd))
                const output = {}
                if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd)) {
                    return output
                }
                const range = Array(Vision.decimalPrecision(((end + 1) - start)/increment, 0))
                const sign = includeNegativeSign ? '(-)' : ''
                range.fill(0)
                range.forEach((item, index) => {
                    const leftRange = index * increment
                    const rightRange = ((index + 1) * increment) - incrementLimit
                    const key = `${sign}${leftRange} - ${sign}${rightRange}`
                    output[key] = data.filter(num => Number.isFinite(num) && num >= leftRange && num <= rightRange).length
                })

                return output
            }

            /**
             * 
             * @param {string} code 
             * @param {PriceHistory[]} history 
             * @param {number} historyDaysNeeded 
             */
            static async updateSettingsAndHistory(code, history, serverUrl, settings = {}, isSettings = false, historyDaysNeeded = 9) {
                /**
                 * 
                 * @param {PriceHistory} data 
                 * @returns {PriceHistory[]}
                 */
                const duplicatePriceHistory = (data) => {
                    if (data.type === PriceAnalysis.PEAK) {
                        return [data, {...data, type: PriceAnalysis.VALLEY}]
                    }

                    return [data, {...data, type: PriceAnalysis.PEAK}]
                }

                try {
                    const dateToConfirm = history?.at(0) ? new Date(history.at(0).date): undefined
                    const formatedCode = PriceAnalysis.codeFormat(code)
                    const businessDaysOfTheYear = PriceAnalysis.confirmDateInMultipleDaysInterval(undefined,dateToConfirm,undefined,12).businessDaysOfTheYear
                    const businessDaysBeforeToday = businessDaysOfTheYear.filter(day => day <= Date.now())
                    // TO-DO explore taking less data for intervals smaller than 30min if needed
                    const historyToUpload = history.filter(item => item.epochDate >= businessDaysBeforeToday.at(-1 * historyDaysNeeded))
                        .flatMap((item) => {
                            // @ts-ignore
                            const {epochDate, volume, percentageChange, ...rest} = item
                            return duplicatePriceHistory(rest)
                        })
                    console.log(historyToUpload)
                    if (serverUrl !== undefined) {
                        await Vision.historyOrSettingsHTTP(formatedCode,historyToUpload,serverUrl,settings,isSettings,{})
                    }
                    console.log('update sent')
                } catch (error) {
                    console.log('updateSettingsAndHistory', error.toString())
                }
                
            }

            /**
             * 
             * @param {number} epochDate 
             * @param {number} daysNumber 
             * @param {boolean} skipWeekend 
             * @returns {number}
             */
            static addBusinessDaysToEpochDate(epochDate, daysNumber, skipWeekend = true) {
                const date = new Date(epochDate)
                const saturday = 6
                const friday = 5
                const sunday = 0
                const weekendDays = [saturday,sunday]
                const triggerDays = [friday,saturday]
                const dateDayIsWeekend = weekendDays.includes(date.getDay())
                const twentyFourHoursInMiliSeconds = 1000*60*60*24
                let dateForSkipWeekend = epochDate
                if (skipWeekend === false) {
                    return epochDate + (twentyFourHoursInMiliSeconds * daysNumber)
                }
                if (skipWeekend === true) {
                    for (let i=0; i < daysNumber; i++) {
                        const dateInstance = new Date(dateForSkipWeekend)
                        const day = dateInstance.getDay()
                        const triggerSkip = triggerDays.includes(dateInstance.getDay())
                        const extendDaysBy = day === friday ? 2 : 1
                        if (triggerSkip) {
                            dateForSkipWeekend += twentyFourHoursInMiliSeconds * extendDaysBy
                        }
                        dateForSkipWeekend += twentyFourHoursInMiliSeconds
                    }
                    return dateForSkipWeekend
                }

            }

            /**
             * 
             * @param {number} startAmount 
             * @param {number} percentageAmount 
             * @param {boolean} negative used to force negative impact when percentageAmount is absolute value
             * @returns {number}
             */
            static percentageFinalAmount(startAmount, percentageAmount, negative = false) {
                const sign  = negative === true ? -1 : 1
                return startAmount*(1 + (sign * percentageAmount/100))
            }

            /**
             * 
             * @param {string | number | Date} dateObjectOrString 
             * @param {string} format 
             * @returns {string}
             */
            static dateStringFormat(dateObjectOrString, format = 'h:m') {
                // Y (year), M (month), D (date), h (hour), m (minute), s (second)
                const date = dateObjectOrString instanceof Date ?  dateObjectOrString : new Date(dateObjectOrString)
                const formatMap = {year: 'Y', month: 'M', day: 'D', hour: 'h', minute: 'm', second: 's'}
                let output = format
                switch (true) {
                    case format.includes(formatMap.year):
                        output = output.replaceAll(formatMap.year, date.getFullYear().toString())
                    case format.includes(formatMap.month):
                        output = output.replaceAll(formatMap.month, String(date.getMonth() + 1))
                    case format.includes(formatMap.day):
                        output = output.replaceAll(formatMap.day, date.getDate().toString())
                    case format.includes(formatMap.hour):
                        output = output.replaceAll(formatMap.hour, date.getHours().toString())
                    case format.includes(formatMap.minute):
                        output = output.replaceAll(formatMap.minute, date.getMinutes().toString())
                    case format.includes(formatMap.second):
                        output = output.replaceAll(formatMap.second, date.getSeconds().toString())
                    default:
                }
                
                return output
            }

            /**
             * 
             * @param {boolean} isCrypto 
             * @returns {[number, number, number]}
             */
            static tradingStartTime(isCrypto = false, minuteOffset = 1, hourOffset = 0) {
                // Hour, Minute, Seconds
                // Add 1 minute to the minute time to have the close price of that minute
                return isCrypto 
                    ? [0 + hourOffset, 0 + minuteOffset, 0] 
                    : [9 + hourOffset, 30 + minuteOffset, 0]
            }
            
            /**
             * 
             * @param {boolean} isCrypto 
             * @returns {[number, number, number]}
             */
            static tradingEndTime(isCrypto = false, minuteOffset = 0, hourOffset = 0, secondsOffset = 0) {
                // Hour, Minute, Seconds
                return isCrypto 
                    ? [23 + hourOffset, 58 + minuteOffset, 0 + secondsOffset] 
                    : [15 + hourOffset, 59 + minuteOffset, 0 + secondsOffset]
            }

            static marketStartTime(isCrypto = false) {
                return PriceAnalysis.tradingStartTime(isCrypto, 0, 0)
            }

            static marketEndTime(isCrypto = false) {
                return isCrypto 
                    ? PriceAnalysis.tradingEndTime(isCrypto, 1, 0, 59)
                    : PriceAnalysis.tradingEndTime(isCrypto, -59, 1, 0)
            }

            /**
             * 
             * @param {boolean} isCrypto 
             * @returns {[number,number,number][]}
             */
            static tinyExitTime(isCrypto = false) {
                const first = PriceAnalysis.tradingEndTime(isCrypto, -19)
                const last = PriceAnalysis.tradingEndTime(isCrypto, -9)
                
                return [first, last]
            }

            /**
             * 
             * @param {boolean} isCrypto 
             * @returns {[number, number, number]}
             */
            static tinyStartTime(isCrypto = false) {
                return PriceAnalysis.tradingStartTime(isCrypto, 15, 3)
            }

            /**
             * 
             * @param {boolean} isCrypto 
             * @returns {[number, number, number]}
             */
            static tradingHistoryUploadTime(isCrypto = false) {
                // Hour, Minute, Seconds
                return isCrypto 
                    ? PriceAnalysis.tradingEndTime(true)
                    : [16, 10, 0] // buffer needed for timezone
            }

            /**
            * 
            * @param {string} code 
            * @returns {string}
            */
            static primaryCode(code) {
                return code.split('_')[0]
            }

            /**
            * 
            * @param {string} code 
            * @returns {string}
            */
            static codeFormat(code) {
                return code.toUpperCase()
            }

            /**
             * 
             * @param {string} code 
             * @returns {string}
             */
            static profitPursuitType(code) {
                const codeLowerCase = code.toLowerCase()
                switch (true) {
                    case codeLowerCase.includes(`_${PriceAnalysis.PROFIT_PURSUIT.SMALL}`):
                    case codeLowerCase.includes('_short'):
                        return PriceAnalysis.PROFIT_PURSUIT.SMALL
                    case codeLowerCase.includes(`_${PriceAnalysis.PROFIT_PURSUIT.TINY}`):
                        return PriceAnalysis.PROFIT_PURSUIT.TINY
                    case codeLowerCase.includes(`_${PriceAnalysis.PROFIT_PURSUIT.INTRA}`):
                        return PriceAnalysis.PROFIT_PURSUIT.INTRA
                    default:
                        return PriceAnalysis.PROFIT_PURSUIT.LARGE
                }
            }

            /**
             * 
             * @param {string} code 
             * @returns {boolean}
             */
            static isTinyProfitPursuit(code) {
                return PriceAnalysis.profitPursuitType(code) === PriceAnalysis.PROFIT_PURSUIT.TINY
            }

            /**
             * 
             * @param {string} code 
             * @returns {boolean}
             */
            static isIntraProfitPursuit(code) {
                return PriceAnalysis.profitPursuitType(code) === PriceAnalysis.PROFIT_PURSUIT.INTRA
            }

            /**
             * 
             * @param {string} code 
             * @returns {boolean}
             */
            static isTinyOrIntraProfitPursuit(code) {
                return PriceAnalysis.isTinyProfitPursuit(code) || PriceAnalysis.isIntraProfitPursuit(code)
            }

            /**
             * 
             * @param {CurrentPrice} currentPrice 
             * @param {Price} lastPrice 
             * @param {Price} previousLastPrice 
             * @returns {undefined | PriceHistory}
             */
            static peakValleyDetection(currentPrice, lastPrice, previousLastPrice) {
                if (lastPrice !== undefined && previousLastPrice !== undefined && currentPrice !== undefined) {
                    const payload = {
                        date: lastPrice.date,
                        epochDate: lastPrice.epochDate,
                        price: lastPrice.price,
                        type: undefined,
                        flags: [],
                    }
                    if (lastPrice.price >= previousLastPrice.price && lastPrice.price > currentPrice.price) {
                        payload.type = 'peak'
                        return payload
                    }
                    if (lastPrice.price <= previousLastPrice.price && lastPrice.price < currentPrice.price) {
                        payload.type = 'valley'
                        return payload
                    }
                }

                return
            }

            /**
             * 
             * @param {number} daysInterval
             * @param {Date} dateToConfirm 
             * @param {number} month 
             * @param {number} nextMonthOffset 
             */
            static confirmDateInMultipleDaysInterval(daysInterval = 1, dateToConfirm = new Date(), month = 0, nextMonthOffset = 1) {
                // relative to the first business day of beginning of the year excluding the new year (mon,tue,wed...)
                // from that day extract all the business days of the year up to todays month
                // loop through all the business days with the days interval up to todays month
                // map the days intervals to be in the format day/month/year
                // check current day exist in the map
                // remember that the business week is 5 days and not 7 when setting the parameter daysInterval
                // count weeks in numbers of 5 => 5 days * 2 is 2 weeks
                // months interval will not work with this logic
                // https://www.timeanddate.com/date/workdays.html?d1=1&m1=1&y1=2025&d2=29&m2=11&y2=2025&ti=on&
                const clonedDate = new Date(dateToConfirm)
                clonedDate.setHours(0,0,0,0)
                const dateFormatString = PriceAnalysis.dateStringFormat(clonedDate, 'D/M/Y')
                const nextMonth = new Date(clonedDate).setMonth(clonedDate.getMonth() + nextMonthOffset)
                const dateAfterNewYear = 2
                const firstDayOfTheYear = new Date(clonedDate)
                firstDayOfTheYear.setFullYear(clonedDate.getFullYear(), month, dateAfterNewYear)
                let firstBusinessDayOfTheYear, businessDayLoop, /** @type {string[]} */businessDaysOfTheYearIntervals
                const businessDaysOfTheYearIntervalsInSeconds = []
                /** @type {number[]} */
                const businessDaysOfTheYear = []
                switch(firstDayOfTheYear.getDay()) {
                    case 0:
                        firstBusinessDayOfTheYear = firstDayOfTheYear.setDate(firstDayOfTheYear.getDate() + 1)
                        break
                    case 6:
                        firstBusinessDayOfTheYear = firstDayOfTheYear.setDate(firstDayOfTheYear.getDate() + 2)
                        break
                    default:
                        firstBusinessDayOfTheYear = firstDayOfTheYear.getTime()
                }
                businessDayLoop = firstBusinessDayOfTheYear
                businessDaysOfTheYear.push(businessDayLoop) // start from the first business day

                while(businessDayLoop < nextMonth) {
                    businessDayLoop += 1000 * 60 * 60 * 24
                    if ([6, 0].includes(new Date(businessDayLoop).getDay())) {   
                        continue
                    }
                    
                    businessDaysOfTheYear.push(businessDayLoop)
                }

                businessDaysOfTheYearIntervals = businessDaysOfTheYear.reduce((previous, current, index) => {
                    if ((index) % daysInterval === 0) {
                        const currentDate = new Date(current)
                        previous.push(PriceAnalysis.dateStringFormat(currentDate, 'D/M/Y'))
                        businessDaysOfTheYearIntervalsInSeconds.push(current)
                    }

                    return previous
                }, [])


                return {
                    confirmed: businessDaysOfTheYearIntervals.includes(dateFormatString),
                    businessDaysOfTheYear,
                    businessDaysOfTheYearIntervals,
                    businessDaysOfTheYearIntervalsInSeconds
                }
            }
            
        }

        static preVision = {
            anomaly: {
                profitThreshold: undefined,
                triggerThreshold: undefined,
                executionMinute: undefined,
            }
        }

        static devConsole = false

        static constants = {
            server: {
                production: {
                    cloud: 'https://styleminions.co/ninja', // [cs]
                    local: 'http://localhost:9000' // [ls]
                },
                development: {
                    cloud: 'http://localhost:7000',
                    local: 'http://localhost:9000'
                },
            },
            serverApi: {
                notify: '/trader/notify'
            },
            notification: {
                subjectGeneral: '[QWA] NOTIFICATION'
            }
        }
        
        /**
         * 
         * @param {string} val 
         * @returns {number}
         */
        static decimalConvert(val) {
            if (val === '' || val === null) {
                return undefined
            }

            const subscript = String(val).match(/₀|₁|₂|₃|₄|₅|₆|₇|₈|₉/)
            const zeroString = '0'
            let numbersAfterZERO = ''
            const subEnum = {
                '₀': 0,
                '₁': 1,
                '₂': 2,
                '₃': 3,
                '₄': 4,
                '₅': 5,
                '₆': 6,
                '₇': 7,
                '₈': 8,
                '₉': 9,
            }
            if (subscript === null) {
                return Number(val)
            }
            numbersAfterZERO = String(val).substring(subscript.index + 1)
            return Number(`0.${zeroString.repeat(subEnum[subscript[0]])}${numbersAfterZERO}`)

        }
        /**
         * 
         * @param {string} val 
         * @returns {string}
         */
        static sanitizePrice(val) {
            if (typeof val === 'string') {
                return val.replace(/[\$\,cadusd]/g, '')
            }

            return val
        }
        /**
         * 
         * @param {number} oldNumber 
         * @param {number} newNumber 
         * @param {boolean} includeSign 
         * @returns {number | undefined}
         */
        static percentageDelta(oldNumber, newNumber, includeSign = false) {
            if ([oldNumber, newNumber].every((item) => typeof item !== 'number')){
                return
            }
            const percentage = (newNumber - oldNumber)*100/oldNumber
            if (includeSign === true) {
                return percentage
            }
            
            return Math.abs(percentage)
        }

        /**
         * 
         * @param {number} first 
         * @param {number} second 
         * @param {number} percentageLimit 
         * @param {boolean} directionPositive 
         * @returns {boolean}
         */
        static numberIsWithinOneDirectionalRange(first, second, percentageLimit, directionPositive = true) {
            const delta = Number(Vision.percentageDelta(first, second, true).toFixed(2))
            const absolutePercentageLimit = Math.abs(percentageLimit)

            if (!directionPositive) {
                return delta <= 0 && delta >= -1 * absolutePercentageLimit
            }

            return delta >= 0 && delta <= absolutePercentageLimit
        }

        /**
         * 
         * @param {number|string} num 
         * @param {number} decimalPlaces 
         * @returns {number|string}
         */
        static decimalPrecision(num, decimalPlaces = 2) {
            // this only work for normal currency numbers. really small numbers very close to 0 become zero or exponential eg 0.005 || 0.00000005
            if (!['string', 'number'].includes(typeof num) || Number.isNaN(num)) {
                return num
            }
            const numberString = num.toString()
            const [first, second] = numberString.split('.')

            if (second === undefined) {
                return num
            }
            
            return Number(`${first}.${second.substring(0, decimalPlaces)}`)
        }

        /**
         * @param {number} profitToTake
         * @returns {number | undefined}
         */
        static calculateProfitChunk(profitToTake) {
            const half = Number(profitToTake)/2
            switch(true) {
                case !(Number.isFinite(profitToTake)):
                case Math.sign(profitToTake) < 0:
                    return undefined
                case profitToTake >= 6:
                    return 3
                case profitToTake > 0.5:
                case profitToTake > 0.01 && profitToTake <= 0.5:
                    return Number(Vision.decimalPrecision(half, 2))
                default:
                    return half
                    
            }
        }

        static trendProbability(code, up = true, epochDate = Date.now()) {
            // this is a moving probability over time so 100 -> 67 at some point in the day
            // do not use high or low for logic because both scenarios can be 100% true at the same time
            const codeFormatted = Vision.PriceAnalysis.codeFormat(code)
            // if (!Vision.PriceAnalysis.isTinyProfitPursuit(codeFormatted)) {
            //     return 0
            // }
            const idaStockVision = window.idaStockVision
            const now = epochDate
            const allPrecisionIntervalsBeforeNow = Array.from(idaStockVision.priceStore.precisionTimeIntervalsToday[codeFormatted].values())
                .filter(i => i.epochDate <= now)
            const trendCriteriaMet = up 
                ? allPrecisionIntervalsBeforeNow.filter(i => i.lastCurrentPrice >= idaStockVision.priceStore.openPrice?.price).length
                : allPrecisionIntervalsBeforeNow.filter(i => i.lastCurrentPrice <= idaStockVision.priceStore.openPrice?.price).length
            
            return trendCriteriaMet/allPrecisionIntervalsBeforeNow.length
        }

        /**
         * 
         * @param {string} code 
         * @param {number} price 
         * @param {string} monthDayYearString 
         * @param {IntervalFlags} tradingInterval 
         * @param {boolean} addToPriceStore 
         * @returns {PriceHistory[]}
         */
        static createHistory(code, price, monthDayYearString, tradingInterval, addToPriceStore = false) {
            const formatedCode = Vision.PriceAnalysis.codeFormat(code)
            const interval = tradingInterval || window.idaStockVision.settings[formatedCode]?.tradingInterval
            const date = new Date(monthDayYearString).toISOString()
            if (interval === undefined || date === undefined || Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[interval] === undefined) {
                throw new Error('something is wrong') 
            }
            /** @type {PriceHistory[]} */
            const history = [Vision.PriceAnalysis.PEAK,Vision.PriceAnalysis.VALLEY].map(type => {
                return {
                    type,
                    price,
                    date,
                    flags: [interval]
                }
            })

            if (addToPriceStore) {
                window.idaStockVision.priceStore.peakValleyHistory.push(...history)
            }

            return history
        }

        /**
         * 
         * @param {PriceHistory | undefined} anchor 
         * @param {number} entryThreshold 
         * @param {number} exitThreshold 
         * @param {number} [entryMultiplier] 
         * @returns {number | undefined}
         */
        static applyEntryExitThresholdToAnchor(anchor, entryThreshold, exitThreshold, entryMultiplier = 1) {
            if (anchor !== undefined && 'price' in anchor && 'type' in anchor) {
                if (anchor.type === Vision.PriceAnalysis.PEAK) {
                    return Vision.PriceAnalysis.percentageFinalAmount(anchor.price, exitThreshold, true)
                }
                if (anchor.type === Vision.PriceAnalysis.VALLEY) {
                    return Vision.PriceAnalysis.percentageFinalAmount(anchor.price, entryThreshold * entryMultiplier)
                }
            }

            return
        }
        /**
         * 
         * @param {string} code 
         * @param {boolean} squashTodaysHistory 
         * @returns {Promise<void>}
         */
        static async uploadTodaysPriceHistory(code = window.idaStockVision.code, squashTodaysHistory = true) {
            try {
                const todayMidnight = new Date().setHours(0,0,0,0)
                const primaryCode = Vision.PriceAnalysis.primaryCode(code)
                const priceStore = window.idaStockVision.priceStore
                let snapShotBasket = []
                const allCodesPeakValleySnapshots = Object.values(priceStore.todaysPeakValleySnapshot).flat()
                const uniquePeakValleySnapshots = allCodesPeakValleySnapshots.flatMap((item) => {
                    const itemExists = snapShotBasket.includes(item)
                    if (!itemExists) {
                        snapShotBasket.push(item)
                    }
                    return itemExists ? [] : item
                })
                if (uniquePeakValleySnapshots.length === 0) {
                    return
                }
                
                const resp = await Vision.historyOrSettingsHTTP(code, uniquePeakValleySnapshots, window.idaStockVision.serverUrl)
                if (resp.ok) {
                    Vision.trackProcess('uploadHistory')
                }
                if (squashTodaysHistory) {
                    const allPeakValleyHistoryBeforeToday = priceStore.peakValleyHistory
                        .filter(history => {
                            if ('epochDate' in history) {
                                return history.epochDate < todayMidnight
                            }
                            return Date.parse(history.date) < todayMidnight
                        })
                    const squashTodaysPeakValleyHistoryForAllCodes = 
                        Array.from(allPeakValleyHistoryBeforeToday).concat(uniquePeakValleySnapshots)
                    priceStore.peakValleyHistory = squashTodaysPeakValleyHistoryForAllCodes
                    // Make sure that lastPrice does not become a peak or valley in the next trading session
                    priceStore.lastPrice = undefined
                    priceStore.previousLastPrice = undefined
                    // TO-DO run for all codes since this is setup only one time regardless of multiple codes initialized
                    window.dispatchEvent(new Event(Vision.PriceAnalysis.EVENT_NAMES.setFutureInterval))
                }
            } catch (error) {
                console.log('Ida Trader Bot - UPLOAD TODAYS PRICE HISTORY', error)
            }
            
        }
        /**
         * 
         * @param {boolean} isCrypto 
         * @param {number} currentTimeoutDateInMiliseconds 
         * @param {Function} callback 
         * @returns {number | undefined}
         */
        static setUploadPricesTimeout(isCrypto, currentTimeoutDateInMiliseconds, callback) {
            // will be initialized by the first code but other codes can continue when the first code is destroyed
            let isSameDate = false
            let currentTimeoutInDateObject
            const nowInMilliSeconds = Date.now()
            const nowInDateObject = new Date(nowInMilliSeconds)
            const [endHour, endMinute, endSecond] = Vision.PriceAnalysis.tradingHistoryUploadTime(isCrypto)
            const uploadTime =  new Date(nowInMilliSeconds).setHours(endHour, endMinute, endSecond,0) 
            const timeDifference = uploadTime - nowInMilliSeconds
            if (currentTimeoutDateInMiliseconds !== undefined) {
                currentTimeoutInDateObject = new Date(currentTimeoutDateInMiliseconds)
                isSameDate = nowInDateObject.getDate() === currentTimeoutInDateObject.getDate()
            }
            if (!isSameDate && timeDifference > 0) {
                setTimeout(callback, timeDifference)
                return uploadTime
            }

        }
        /**
         * @param {string} code
         * @param {boolean} noHistory
         * @returns {Promise<Response>}
         */
        static statusHTTP(code, noHistory = true) {
            const queryParams = new URLSearchParams()
            queryParams.append('code', code)
            queryParams.append('noHistory', noHistory === true ? '1' : '0')
            return fetch(`${window.idaStockVision.serverUrl}/trader/status?${queryParams.toString()}`, {
                method: 'GET',
                mode: 'cors',
            })
        }
        /**
         * 
         * @param {string} code 
         * @param {PriceHistory[]} snapshotToUpload 
         * @param {string} serverUrl 
         * @param {Object<string,string>} additionalPayload 
         * @param {RequestInit} fetchOptions 
         * @param {boolean} isSettings
         * @returns {Promise<Response>}
         */
        static historyOrSettingsHTTP(code, snapshotToUpload = [], serverUrl = window.idaStockVision.serverUrl, additionalPayload = {}, isSettings = false, fetchOptions = {}) {
            const primaryCode = Vision.PriceAnalysis.primaryCode(code)
            const peakValleyToday = snapshotToUpload
            const payload = {code, primaryCode, peakValleyToday}
            Object.entries(additionalPayload).filter(item => item.at(1) !== undefined).forEach(item => payload[item[0]] = item[1])
            const service = isSettings ? 'settings' : 'history'

            return fetch(`${serverUrl}/trader/${service}`, {
                method: 'POST',
                mode: 'cors',
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(payload),
                ...fetchOptions
            })
        }
        /**
         * 
         * @param {string} code 
         * @param {boolean} restartCounter 
         * @returns {Promise<void>}
         */
        static async positionStatusPolling(code = window.idaStockVision.code, restartCounter = false) {
            try {
                if (restartCounter) {
                    clearTimeout(window.idaStockVision.statusTimeoutInstance)
                    window.idaStockVision.statusCounter = 0
                }
                const resp = await Vision.statusHTTP(code)
                const data = await resp.json()
                const codes = Object.keys(window.idaStockVision.positionIn)
                const timeOutSeconds = window.idaStockVision.statusTimeoutList.at(window.idaStockVision.statusCounter)
                codes.forEach((item) => {
                    if (item in data) {
                        const position = data[item].position === Vision.PriceAnalysis.ACTION.IN ? true : false
                        window.idaStockVision.positionIn[item] = position
                        window.idaStockVision.priceStore.currentPosition[item].position = position
                        window.idaStockVision.priceStore.currentPosition[item].date = data[item]?.date
                        window.idaStockVision.priceStore.currentPosition[item].epochDate = Date.parse(data[item]?.date)
                        window.idaStockVision.priceStore.currentPosition[item].price = data[item]?.price
                        window.idaStockVision.priceStore.currentPosition[item].originalPrice = data[item]?.originalPrice
                        window.idaStockVision.priceStore.currentPosition[item].profitChunkPrice  = data[item]?.profitChunkPrice
                        const backendConfirmedProfitChunkPrice = 'isProfitChunkExit' in window.idaStockVision.lastNotificationSent[item] 
                            && window.idaStockVision.lastNotificationSent[item].isProfitChunkExit === true
                            && data[item].profitChunkPrice === window.idaStockVision.lastNotificationSent[item].currentPrice
                        const tradeFailedToExecuteTinyCode = Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(item)
                            && window.idaStockVision.statusTimeoutList.length === window.idaStockVision.statusCounter + 1
                            && 'action' in window.idaStockVision.lastNotificationSent[item]
                            && window.idaStockVision.priceStore.currentPosition[item].position !== Vision.PriceAnalysis[Vision.PriceAnalysis.REVERSED_ACTION[window.idaStockVision.lastNotificationSent[item].action]]
                        if (backendConfirmedProfitChunkPrice || tradeFailedToExecuteTinyCode) {
                            Vision.purgeNotificationLastSent(item)
                        }
                    }
                })
                if (timeOutSeconds !== undefined) {
                    window.idaStockVision.statusTimeoutInstance = setTimeout(window.idaStockVision.tools.positionStatusPolling, timeOutSeconds)
                    window.idaStockVision.statusCounter++
                }
            } catch (error) {
                const errorMessage = ['Vision - POSITION STATUS POLLING', error.toString()]
                console.log(...errorMessage)
                Vision.notify(errorMessage.join('-'))
            }
            
        }

        watch = () => {
            try {
                const origin = location.origin
                const observeOptions = {subtree: true, childList: true, characterData: true, characterDataOldValue: true}
                let priceElement, priceSelector, priceHighAndLowRangeElement, priceLowRangeElement, priceHighRangeElement, highAndLowMutationObserver,
                    lowMutationObserver, highMutationObserver, openPriceElement, prevClosePriceElement
                window.idaStockVision.mutationObservers[this.#code] = new MutationObserver(this.mutationObserverCallback)
                const storeHighLowRangeGeneral = (lowElementText, highElementText) => {
                    if (lowElementText !== undefined) {
                        window.idaStockVision.priceStore.marketHighLowRange.low = Vision.decimalConvert(Vision.sanitizePrice(lowElementText))
                    }
                    if (highElementText !== undefined) {
                        window.idaStockVision.priceStore.marketHighLowRange.high = Vision.decimalConvert(Vision.sanitizePrice(highElementText))
                    }
                }
                const storeGeneral = (object, property, elementOrNode, shouldObserve=false) => {
                    if (elementOrNode !== undefined) {
                        object[property] = Vision.decimalConvert(Vision.sanitizePrice(elementOrNode.textContent || elementOrNode.nodeValue))

                        if(shouldObserve){
                            const observer = new MutationObserver((mutationArray, observerInstance) => {
                                const lastRecord = mutationArray.at(-1)
                                storeGeneral(object, property, lastRecord.target, false)                      
                            })
                            observer.observe(elementOrNode, observeOptions)

                        }
                    }
                }
                const storeJointHighLowRange = (elementText) => {
                    const value = elementText.split('-')
                    window.idaStockVision.priceStore.marketHighLowRange.low = Vision.decimalConvert(Vision.sanitizePrice(value[0]))                 
                    window.idaStockVision.priceStore.marketHighLowRange.high = Vision.decimalConvert(Vision.sanitizePrice(value[1]))
                }
                const setUpGeneralHighLowRangeMutations = () => {
                    if (priceLowRangeElement !== null && priceHighRangeElement !== null) {
                        storeHighLowRangeGeneral(priceLowRangeElement.innerText)
                        storeHighLowRangeGeneral(undefined, priceHighRangeElement.innerText)
                        lowMutationObserver = new MutationObserver((mutationArray, observerInstance) => {
                            const lastRecord = mutationArray.at(-1)
                            const targetValue = lastRecord.target.nodeValue || lastRecord.target.textContent
                            storeHighLowRangeGeneral(targetValue)                      
                        })
                        highMutationObserver = new MutationObserver((mutationArray, observerInstance) => {
                            const lastRecord = mutationArray.at(-1)
                            const targetValue = lastRecord.target.nodeValue || lastRecord.target.textContent
                            storeHighLowRangeGeneral(undefined, targetValue)                      
                        })
                        lowMutationObserver.observe(priceLowRangeElement, observeOptions)
                        highMutationObserver.observe(priceHighRangeElement, observeOptions)
                    }
                }

                const backFillPrecisionIntervals = async (quotesPromise) => {
                    // makes sure we only implement after market start time
                    const marketStartTime = new Date()
                    marketStartTime.setHours(...Vision.PriceAnalysis.marketStartTime(this.#isCrypto),0)
                    if (!Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(this.#code) || Date.now() <= marketStartTime.getTime()) {
                        return
                    }
                    const priceStore = window.idaStockVision.priceStore
                    const precisionIntervals = priceStore.precisionTimeIntervalsToday[this.#code]
                    const low = priceStore.marketHighLowRange.low
                    const high = priceStore.marketHighLowRange.high
                    /** @type Map<string, Price>*/
                    const quoteMap = await quotesPromise()
                    // if needed move logic out of watch() into traderSetup()
                    // Array.from(quoteMap.entries()).forEach(item => {
                    //     if (precisionIntervals.has(item[0])) {
                    //         precisionIntervals.get(item[0]).lastCurrentPrice = item[1].price
                    //     }
                    // })
                    console.log(quoteMap)
                    priceStore.marketHighLowRange.precisionLow = {...quoteMap.get('lowest')}
                    priceStore.marketHighLowRange.precisionHigh = {...quoteMap.get('highest')}
                    // update date for general low and high data for calculation accuracy
                    priceStore.marketHighLowRange._low.date = priceStore.marketHighLowRange.precisionLow.date
                    priceStore.marketHighLowRange._low.epochDate = priceStore.marketHighLowRange.precisionLow.epochDate
                    priceStore.marketHighLowRange._high.date = priceStore.marketHighLowRange.precisionHigh.date
                    priceStore.marketHighLowRange._high.epochDate = priceStore.marketHighLowRange.precisionHigh.epochDate
                }

                switch(true) {
                    case origin.includes('nasdaq'):
                        const websiteName = 'nasdaq'
                        priceSelector = window.idaStockVision.cssSelectors[websiteName].price // needed for manual retrieval of price
                        priceElement = window.idaStockVision.cssSelectors[websiteName].price()
                        priceHighAndLowRangeElement = window.idaStockVision.cssSelectors[websiteName].highLowRange()
                        prevClosePriceElement = window.idaStockVision.cssSelectors[websiteName]?.previousClosePrice()
                        openPriceElement = window.idaStockVision.cssSelectors[websiteName]?.openPrice()
                        if (priceHighAndLowRangeElement !== null) {
                            storeJointHighLowRange(priceHighAndLowRangeElement.innerText)
                            highAndLowMutationObserver = new MutationObserver((mutationArray, observerInstance) => {
                                const lastRecord = mutationArray.at(-1)
                                const targetValue = lastRecord.target.nodeValue || lastRecord.target.textContent
                                storeJointHighLowRange(targetValue)                      
                            })
                            highAndLowMutationObserver.observe(priceHighAndLowRangeElement, observeOptions)
                        }
                        storeGeneral(window.idaStockVision.priceStore, 'yesterdayClosePrice', prevClosePriceElement, true)
                        storeGeneral(window.idaStockVision.priceStore, 'openPrice', openPriceElement, true)
                        break
                    case origin.includes('cboe'):
                        priceSelector = window.idaStockVision.cssSelectors.cboe.price
                        priceElement = window.idaStockVision.cssSelectors.cboe.price()
                        priceLowRangeElement = window.idaStockVision.cssSelectors.cboe.lowRange()
                        priceHighRangeElement = window.idaStockVision.cssSelectors.cboe.highRange()
                        setUpGeneralHighLowRangeMutations()
                        break
                    case origin.includes('webull'):
                        priceSelector = window.idaStockVision.cssSelectors.webull.price
                        priceElement = window.idaStockVision.cssSelectors.webull.price()
                        priceLowRangeElement = window.idaStockVision.cssSelectors.webull.lowRange()
                        priceHighRangeElement = window.idaStockVision.cssSelectors.webull.highRange()
                        prevClosePriceElement = window.idaStockVision.cssSelectors.webull.previousClosePrice()
                        openPriceElement = window.idaStockVision.cssSelectors.webull.openPrice()
                        setUpGeneralHighLowRangeMutations()
                        storeGeneral(window.idaStockVision.priceStore, 'yesterdayClosePrice', prevClosePriceElement, true)
                        storeGeneral(window.idaStockVision.priceStore, 'openPrice', openPriceElement, true)
                        backFillPrecisionIntervals(window.idaStockVision.cssSelectors.webull.quotes)
                        break
                    case origin.includes('google'):
                        const codeFromUrl = location.pathname.split('/').at(-1).split(':')[0]
                        priceSelector = () => window.idaStockVision.cssSelectors.google.price(codeFromUrl)
                        priceElement = window.idaStockVision.cssSelectors.google.price(codeFromUrl)
                        priceLowRangeElement = window.idaStockVision.cssSelectors.google.lowRange(codeFromUrl)
                        priceHighRangeElement = window.idaStockVision.cssSelectors.google.highRange(codeFromUrl)
                        prevClosePriceElement = window.idaStockVision.cssSelectors.google.previousClosePrice(codeFromUrl)
                        openPriceElement = window.idaStockVision.cssSelectors.google.openPrice(codeFromUrl)
                        setUpGeneralHighLowRangeMutations()
                        storeGeneral(window.idaStockVision.priceStore, 'yesterdayClosePrice', prevClosePriceElement, true)
                        storeGeneral(window.idaStockVision.priceStore, 'openPrice', openPriceElement, true)
                        break
                    case origin.includes('livecoinwatch'):
                        priceSelector = window.idaStockVision.cssSelectors.livecoinwatch.price
                        priceElement = window.idaStockVision.cssSelectors.livecoinwatch.price()
                        priceLowRangeElement = window.idaStockVision.cssSelectors.livecoinwatch.lowRange()
                        priceHighRangeElement = window.idaStockVision.cssSelectors.livecoinwatch.highRange()
                        setUpGeneralHighLowRangeMutations()
                        break
                    case origin.includes('localhost'):
                        priceSelector = window.idaStockVision.cssSelectors.local.price
                        priceElement = window.idaStockVision.cssSelectors.local.price()
                        priceLowRangeElement = window.idaStockVision.cssSelectors.local.lowRange()
                        priceHighRangeElement = window.idaStockVision.cssSelectors.local.highRange()
                        prevClosePriceElement = window.idaStockVision.cssSelectors.local.previousClosePrice()
                        openPriceElement = window.idaStockVision.cssSelectors.local.openPrice()
                        setUpGeneralHighLowRangeMutations()
                        storeGeneral(window.idaStockVision.priceStore, 'yesterdayClosePrice', prevClosePriceElement, true)
                        storeGeneral(window.idaStockVision.priceStore, 'openPrice', openPriceElement, true)
                        break
                    default:
                        // add tradingview
                        throw new Error('website css selectors do not exist')
                }

                if (priceElement === null || priceElement === undefined) {
                    throw new Error('can\'t find price')
                }
                window.idaStockVision.mutationObservers[this.#code].observe(priceElement, observeOptions)
                window.idaStockVision.priceStore.marketHighLowRange.priceCssSelector = priceSelector
            } catch (error) {
                console.log('Ida Trader Bot - WATCH STOCK', error)
            }
        }
        /**
         * 
         * @param {string} code 
         */
        static destroyCode(code) {
            const codeUpperCase = code.toUpperCase()
            window.dispatchEvent(new CustomEvent(Vision.PriceAnalysis.EVENT_NAMES.destroyCode, {detail: {code: codeUpperCase}}))
        }
        /**
         * 
         * @param {string} code 
         */
        static pauseWatchCode(code) {
            const codeUpperCase = code.toUpperCase()
            window.idaStockVision.mutationObservers[codeUpperCase].disconnect()
        }
        static calcDayToDayUpwardTrend() {
            const priceStore = window.idaStockVision.priceStore
            const prevCloseToOpenPrice = Vision.percentageDelta(priceStore.yesterdayClosePrice?.price, priceStore.openPrice?.price, true) >= 0
            const prevCloseToHighestPrice = Vision.percentageDelta(priceStore.yesterdayClosePrice?.price, priceStore.marketHighLowRange.high?.price, true) >= 0
            priceStore.isUpwardTrendDayToDay = prevCloseToOpenPrice || prevCloseToHighestPrice
        }
        /**
         * 
         * @param {string} code 
         */
        async traderSetUp(code = this.#code) {         
            if (window.idaStockVision === undefined) {
                window.idaStockVision = {
                    positionIn: {},
                    notificationInProgress: {},
                    lastNotificationSent: {},
                    mutationObservers: {},
                    consoleClearInstance: window.setInterval(()=>{console.clear()}, 1000*60*20),
                    // window.idaStockVision is deleted before function fires rendering it usless
                    // windowCloseEventListener: window.addEventListener('beforeunload', () => {uploadTodaysPriceHistory(undefined,false)}),
                    code: code,
                    statusTimeoutList: [60*1000,60*1000,60*1000,60*1000,60*1000*3,60*1000*5,60*1000*10,60*1000*20,60*1000*20,60*1000*60,60*1000*60,60*1000*60,60*1000*60,60*1000*60,60*1000*60],
                    statusTimeoutInstance: undefined,
                    statusCounter: 0,
                    intervalInspectorInstance: {},
                    timeoutInspectorInstance: {},
                    tinyExitTimeoutInstance: undefined,
                    serverUrl: '',
                    localServerUrl: '',
                    notificationServerUrl: '',
                    tradingStartTime: Vision.PriceAnalysis.tradingStartTime(this.#isCrypto),
                    tradingEndTime: Vision.PriceAnalysis.tradingEndTime(this.#isCrypto),
                    priceStore: {
                        lastPrice: undefined,
                        previousLastPrice: undefined,
                        marketHighLowRange: {
                            _low: undefined,
                            get low(){return this._low},
                            set low(val) {
                                const now = new Date()
                                // @ts-ignore
                                this._low = {price: Number(Vision.decimalPrecision(val)), epochDate: now.getTime(), date: now.toISOString()}
                                this.eventTarget.dispatchEvent(new Event('low'))
                                Vision.calcDayToDayUpwardTrend()
                                Vision.detectAnomaly()
                            },
                            _high: undefined,
                            get high(){return this._high},
                            set high(val) {
                                const now = new Date()
                                // @ts-ignore
                                this._high = {price: val, epochDate: now.getTime(), date: now.toISOString()}
                                // this.eventTarget.dispatchEvent(new Event('high'))
                                Vision.calcDayToDayUpwardTrend()
                            },
                            get lowToHighDelta(){
                                if (Number.isFinite(this.low?.price) && Number.isFinite(this.high?.price) && this.high.epochDate > this.low.epochDate) {
                                    return Vision.percentageDelta(this.low.price,this.high.price)
                                }
                                return undefined
                            },
                            get precisionLowToPrecisionHighDelta(){
                                if (Number.isFinite(this.precisionLow?.price) && Number.isFinite(this.precisionHigh?.price)) {
                                    return Vision.percentageDelta(this.precisionLow.price,this.precisionHigh.price)
                                }
                                return undefined
                            },
                            executedLows: new Map(),
                            precisionLow: undefined,
                            precisionHigh: undefined,
                            postStartTimePrecisionLow: undefined,
                            postStartTimePrecisionHigh: undefined,
                            postCurrentPositionLow: undefined,
                            postCurrentPositionHigh: undefined,
                            eventTarget: new EventTarget(),
                            anomalySettings: {
                                preAnchor: undefined,
                                anchor: undefined,
                                postAnchor: undefined,
                                timeoutInstance: undefined,
                                triggerThreshold: Vision.preVision.anomaly.triggerThreshold || 4,
                                profitThreshold: Vision.preVision.anomaly.profitThreshold || 0.5,
                                executionMinute: Vision.preVision.anomaly.executionMinute || 16,
                                get netProfitPercentage() {
                                    const currentPrice = window.idaStockVision.priceStore.marketHighLowRange.currentPrice
                                    const anomalyDifference = Vision.percentageDelta(this.preAnchor,this.postAnchor)
                                    const percentageOfProfitToTake = this.profitThreshold * anomalyDifference
                                    const priceAtMaximumProfit = Vision.PriceAnalysis.percentageFinalAmount(this.postAnchor, percentageOfProfitToTake)
                                    const netProfitPercentage = Vision.percentageDelta(currentPrice.price, priceAtMaximumProfit, true)
                                    return netProfitPercentage
                                }
                            },
                            priceCssSelector: undefined,
                            get currentPrice() {
                                if (typeof this.priceCssSelector !== 'function') {
                                    return
                                }
                                const now = new Date()
                                const priceElement = this.priceCssSelector()
                                const elementValue = priceElement instanceof HTMLElement ? priceElement.innerText : priceElement.nodeValue
                                
                                const price = Vision.decimalConvert(Vision.sanitizePrice(elementValue))
                                return {price, epochDate: now.getTime(), date: now.toISOString()}
                            }
                        },
                        isUpwardTrendDayToDay: false,
                        _yesterdayClosePrice: undefined,
                        _openPrice: undefined,
                        set yesterdayClosePrice(val){
                            const now = new Date()
                                // @ts-ignore
                            this._yesterdayClosePrice = {price: Number(Vision.decimalPrecision(val)), epochDate: now.getTime(), date: now.toISOString()}
                            Vision.calcDayToDayUpwardTrend()
                            Vision.detectAnomaly()
                        },
                        set openPrice(val){
                            const now = new Date()
                                // @ts-ignore
                            this._openPrice = {price: Number(Vision.decimalPrecision(val)), epochDate: now.getTime(), date: now.toISOString()}
                            Vision.calcDayToDayUpwardTrend()
                            Vision.detectAnomaly()
                        },
                        get yesterdayClosePrice(){return this._yesterdayClosePrice},
                        get openPrice(){return this._openPrice},
                        peakValleyHistory: [],
                        highestPeakAndLowestValleyToday: {},
                        todaysPeakValleySnapshot: {},
                        currentPosition: {},
                        analysis: {},
                        priceTimeIntervalsToday: {},
                        precisionTimeIntervalsToday: {},
                        uploadTodaysPriceTime: undefined,
                    },
                    tools: {
                        decimalConvert: Vision.decimalConvert,
                        percentageDelta: Vision.percentageDelta,
                        percentageFinalAmount: Vision.PriceAnalysis.percentageFinalAmount,
                        uploadTodaysPriceHistory: Vision.uploadTodaysPriceHistory,
                        positionStatusPolling: Vision.positionStatusPolling,
                        destroyCode: Vision.destroyCode,
                        pauseWatchCode: Vision.pauseWatchCode,
                    },
                    settings: {},
                    processTracker: {
                        tradingInterval: {},
                        uploadHistory: undefined,
                        tinyExit: undefined,
                    },
                    server: {
                        production: {
                            cloud: 'https://styleminions.co/ninja', // [cs]
                            local: 'http://localhost:9000' // [ls]
                        },
                        development: {
                            cloud: 'http://localhost:7000',
                            local: 'http://localhost:9000'
                        },
                    },
                    cssSelectors: {
                        nasdaq: {
                            // use summary page of quote to get all elements & must scroll down to load components that have summary data
                            // make sure you always explicitly penetrate any custom element mutation you want to observe or else there will be no mutation observed
                            price: () => document.querySelector('quote-header').shadowRoot.querySelector('.quote-header__container .quote-header__pricing-information nef-typography').shadowRoot.querySelector('span'),
                            highLowRange: () => document.querySelector('quote-header').shadowRoot.querySelector('.quote-header__container .quote-header__asset-information-wrapper .header-info-day-range-wrapper .header-info-day-range-info'),
                            fiftyTwoWeekHighLowRange: () => document.querySelector('quote-header').shadowRoot.querySelector('.quote-header__container .quote-header__asset-information-wrapper .header-info-range-wrapper .header-info-range-info span'),
                            previousClosePrice: () => document.querySelector('nsdq-mercury-key-data nsdq-mercury-table').shadowRoot.querySelector('.table:first-child .table-body .table-row:last-child .table-cell:last-child body')
                        },
                        yahoo: {
                            // csp locked
                            price: () => document.querySelector("div.price > section > div > div:nth-child(1) > section > div.container > div:nth-child(1) > span"),
                            preMarketAndAfterHoursPrice: () => document.querySelector("div.price > section > div > div:nth-child(2) > section > div.container > div:nth-child(1) > span"),
                            highLowRange: () => document.querySelector("fin-streamer[data-field=regularMarketDayRange]"),
                        },
                        livecoinwatch: {
                            price: () => document.querySelector('.coin-price-large .price'),
                            lowRange: () => document.evaluate('//*[@id="__next"]/div/div[1]/main/div/div[2]/div[1]/div/div/section/div[3]/div[2]/div[2]/div[2]/span',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                            highRange: () => document.evaluate('//*[@id="__next"]/div/div[1]/main/div/div[2]/div[1]/div/div/section/div[3]/div[2]/div[2]/div[3]/span',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                        },
                        cboe: {
                            price: () => document.querySelector('#singleSecurityQuote > div > div > div > div> div:nth-child(2) > h2'),
                            lowRange: () => document.querySelector('#singleSecurityQuote > div > div > div > div > div:nth-child(4) > h3'),
                            highRange: () => document.querySelector('#singleSecurityQuote > div > div > div > div > div:nth-child(3) > h3'),
                        },
                        tmx: {
                            // no websocket update
                            price: () => document.evaluate('//*[@id="js-category-content"]/div[1]/div[1]/div/div/div/div[3]/div[1]/div/div[1]/span[1]',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                            lowRange: () => document.querySelector('div[data-testid=dayHighLow-value] span:last-child'),
                            highRange: () => document.querySelector('div[data-testid=dayHighLow-value] span:first-child'),
                        },
                        webull: {
                            // https only
                            price: () => document.querySelector("#app > section > div > div > div > div > div > div:nth-child(2) > div > div"),
                            preMarketAndAfterHoursPrice: () => document.querySelector("#app > section > div > div > div > div > div > div:nth-child(2) > div > div > span"),
                            lowRange: () => document.evaluate('//*[@id="app"]/section/div[1]/div/div[2]/div[2]/div/div[2]/div[2]/div[2]',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                            highRange: () => document.evaluate('//*[@id="app"]/section/div[1]/div/div[2]/div[2]/div/div[2]/div[1]/div[2]',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                            openPrice: () => document.evaluate('//*[@id="app"]/section/div[1]/div/div[2]/div[2]/div/div[1]/div[1]/div[2]',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                            previousClosePrice: () => document.evaluate('//*[@id="app"]/section/div[1]/div/div[2]/div[2]/div/div[1]/div[2]/div[2]',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                            quotes: async () => {
                                /** @ts-ignore @type {number} */
                                const tickerId = Object.values(window.__initState__.tickerMap).at(0).tickerInfo.tickerId
                                const response = await fetch(`https://quotes-gw.webullfintech.com/api/quote/charts/queryMinutes?period=d1&tickerIds=${tickerId}`, {
                                    "headers": {
                                        "accept": "*/*",
                                        "accept-language": "en-US,en;q=0.9",
                                        "app": "global",
                                        "app-group": "broker",
                                        "appid": "wb_web_us",
                                        "device-type": "Web",
                                        "hl": "en",
                                        "os": "web",
                                        "osv": "i9zh",
                                        "ph": "MacOS Chrome",
                                        "platform": "web",
                                        "sec-ch-ua": "\"Chromium\";v=\"149\", \"Not)A;Brand\";v=\"24\"",
                                        "sec-ch-ua-mobile": "?0",
                                        "sec-ch-ua-platform": "\"macOS\"",
                                        "sec-fetch-dest": "empty",
                                        "sec-fetch-mode": "cors",
                                        "sec-fetch-site": "cross-site",
                                        "tz": "America/Toronto",
                                    },
                                    "referrer": "https://www.webull.com/quote/nyse-xom",
                                    "body": null,
                                    "method": "GET",
                                    "mode": "cors",
                                    "credentials": "omit"
                                })
                                const formatedResponse = await response.json()
                                /** @type Map<string, Price>*/
                                const output = new Map()
                                formatedResponse[0].data.forEach(item => {
                                    const [epochSeconds, openPrice, closePrice, highPrice, lowPrice, prevDayClosePrice, volume] = item.split(',')
                                    const epochMiliseconds = Number(epochSeconds) * 1000
                                    const hourMinute = Vision.PriceAnalysis.dateStringFormat(epochMiliseconds, 'h:m')
                                    output.set(hourMinute, {price: Number(closePrice), epochDate: epochMiliseconds, date: new Date(epochMiliseconds).toISOString()})
                                })
                                const sorted = Array.from(output.values()).sort((a,b) => a.price - b.price)
                                output.set('lowest', sorted.at(0))
                                output.set('highest', sorted.at(-1))
                                return Promise.resolve(output)
                            },
                        },
                        tradingview: {
                            // https only
                            price: () => document.evaluate('//*[@id="js-category-content"]/div[1]/div[1]/div/div/div/div[3]/div[1]/div/div[1]/span[1]',document,null,XPathResult.ANY_UNORDERED_NODE_TYPE,null).singleNodeValue,
                        },
                        google: {
                            // too slow compared to nasdaq
                            price: (code) => document.querySelector(`body > c-wiz[data-p*="${code}" i] > div > div > div > div > main > div > div > c-wiz > div > div> c-wiz > div > div > div > div > div > div > div > div > span > span`),
                            preMarketAndAfterHoursPrice: (code) => document.querySelector(`body > c-wiz[data-p*="${code}" i] > div > div > div > div > main > div > div > c-wiz > div > div > c-wiz > div > div > div > div > div > div:last-child > div > div > span > span`),
                            lowRange: (code) => document.querySelector(`body > c-wiz[data-p*="${code}" i] > div > div > div > div > main > div > div > c-wiz > div > span > div > div > div:nth-child(2) > span > div > div > div > c-wiz > div > div > div:nth-child(1) > div:nth-child(3) > div:last-child`),
                            highRange: (code) => document.querySelector(`body > c-wiz[data-p*="${code}" i] > div > div > div > div > main > div > div > c-wiz > div > span > div > div > div:nth-child(2) > span > div > div > div > c-wiz > div > div > div:nth-child(1) > div:nth-child(2) > div:last-child`),
                            openPrice: (code) => document.querySelector(`body > c-wiz[data-p*="${code}" i] > div > div > div > div > main > div > div > c-wiz > div > span > div > div > div:nth-child(2) > span > div > div > div > c-wiz > div > div > div:nth-child(1) > div:nth-child(1) > div:last-child`),
                            previousClosePrice: (code) => document.querySelector(`body > c-wiz[data-p*="${code}" i] > div > div > div > div > main > div > div > c-wiz > div > div > c-wiz > div > div > div > div > div > div > div:nth-child(2) > div > span`),
                        },
                        local: {
                            price: () => document.querySelector('token-vision').shadowRoot.querySelector('.price .last'),
                            lowRange: () => document.querySelector('token-vision').shadowRoot.querySelector('.low-value'),
                            highRange: () => document.querySelector('token-vision').shadowRoot.querySelector('.high-value'),
                            openPrice: () => document.querySelector('token-vision').shadowRoot.querySelector('.open-value'),
                            previousClosePrice: () => document.querySelector('token-vision').shadowRoot.querySelector('.prev-value'),
                        }

                    },
                    constants: {},
                    reports: [],
                    cache: new Map()
                }

                const monitorBroadcastChannel = new BroadcastChannel(Vision.PriceAnalysis.EVENT_NAMES.monitorReport)
                const statusBroadcastChannel = new BroadcastChannel(Vision.PriceAnalysis.EVENT_NAMES.statusUpdate)
                const currentStateBroadcastChannel = new BroadcastChannel(Vision.PriceAnalysis.EVENT_NAMES.currentState)
                monitorBroadcastChannel.addEventListener('message', (/** @type{MessageEvent} */messageEvent) => {
                    const isEndOfDay = messageEvent.data
                    console.log(`monitor inspection: ${Vision.monitorReport(isEndOfDay, this.#isCrypto)}`)
                })
                statusBroadcastChannel.addEventListener('message', (/** @type{MessageEvent} */messageEvent) => {
                    const messagePrimaryCode = messageEvent.data
                    if (messagePrimaryCode === Vision.PriceAnalysis.primaryCode(window.idaStockVision.code) || messagePrimaryCode === 'all') {
                        console.log(`starting status polling: ${messagePrimaryCode}`)
                        window.idaStockVision.tools.positionStatusPolling(undefined, true)
                    }
                })
                currentStateBroadcastChannel.addEventListener('message', (/** @type{MessageEvent} */messageEvent) => {
                    const command = messageEvent.data
                    if (command === Vision.PriceAnalysis.primaryCode(window.idaStockVision.code) || command === 'all') {
                        const {settings, code, cache, lastNotificationSent} = window.idaStockVision
                        const {marketHighLowRange, currentPosition, precisionTimeIntervalsToday} = window.idaStockVision.priceStore
                        const precisionIntervals = Object.fromEntries(precisionTimeIntervalsToday[code].entries())
                        const state = {settings, code, cache, lastNotificationSent, marketHighLowRange, currentPosition, precisionIntervals}
                        currentStateBroadcastChannel.postMessage(JSON.stringify({[code]: state}))
                    }
                })
                Vision.connectServerSentEvents(Vision.PriceAnalysis.primaryCode(code))

                // when we gain back internet connection
                window.addEventListener('online', (event) => {
                    console.log('Vision - Back Online!!')
                    window.idaStockVision.tools.positionStatusPolling(undefined, true)
                })
                
            }

            if (!(code in window.idaStockVision.positionIn)) {
                const codeStartTime = window.idaStockVision.tradingStartTime
                const isTinyCode = Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(code)
                window.idaStockVision.positionIn[code] = false
                window.idaStockVision.notificationInProgress[code] = false
                window.idaStockVision.lastNotificationSent[code] = {}
                window.idaStockVision.priceStore.currentPosition[code] = 
                    /** @type {Position}*/ 
                    ({
                        position: false,
                        _price: undefined,
                        get price() {
                            return this._price
                        },
                        set price(val) {
                            if (val === this._price) {
                                return
                            }
                            this._price = val
                            Vision.adjustTinyProfitChunkThreshold(code, this.price)
                            window.idaStockVision.priceStore.marketHighLowRange.postCurrentPositionLow = undefined
                            window.idaStockVision.priceStore.marketHighLowRange.postCurrentPositionHigh = undefined
                            if (Vision.PriceAnalysis.isIntraProfitPursuit(code)) {
                                window.clearTimeout(window.idaStockVision.settings[code].intraTimeoutInstance)
                                window.idaStockVision.settings[code].intraTimeoutInstance = undefined
                            }
                        }
                    })
                window.idaStockVision.priceStore.analysis[code] = () => Vision.deriveAnalysis(code)
                window.idaStockVision.priceStore.todaysPeakValleySnapshot[code] = []
                window.idaStockVision.priceStore.highestPeakAndLowestValleyToday[code] = []
                window.idaStockVision.priceStore.marketHighLowRange.executedLows.set(code, new Set())
                window.idaStockVision.intervalInspectorInstance[code] = undefined
                window.idaStockVision.timeoutInspectorInstance[code] = undefined
                window.idaStockVision.tools[`watch_${code}`] = this.watch
                window.idaStockVision.tools[`destroy_${code}`] = () => Vision.destroyCode(code)
                window.idaStockVision.tools[`pause_${code}`] = () => Vision.pauseWatchCode(code)
                window.idaStockVision.tools[`purgeNotification_${code}`] = () => Vision.purgeNotificationLastSent(code)
                window.idaStockVision.settings[code] = {
                    tradingInterval: this.#tradingInterval,
                    precisionInterval: this.#precisionInterval,
                    isCrypto: this.#isCrypto,
                    experiment: false,
                    entryPercentageThreshold: this.#entryPercentage || undefined,
                    exitPercentageThreshold: this.#exitPercentage || undefined,
                    entryMultiplier: Vision.PriceAnalysis.ENTRY_MULTIPLIER[Vision.PriceAnalysis.profitPursuitType(code)] || undefined,
                    manualEntryPriceThreshold: this.#manualEntryPrice || undefined,
                    manualExitPriceThreshold: this.#manualExitPrice || undefined,
                    _profitThreshold: undefined,
                    set profitThreshold(val){
                        this._profitThreshold = val
                        if (this.profitChunkThreshold !== undefined) {
                            this.profitChunkThreshold = Vision.calculateProfitChunk(val)
                        }
                    },
                    get profitThreshold(){return this._profitThreshold},
                    lossThreshold: undefined,
                    entryPrecisionThreshold: Vision.PriceAnalysis.entryExitPricePrecisionThreshold,
                    profitChunkThreshold: undefined,
                    maxTinyEntryPercentageThreshold: 2,
                    tinyRunAwayDeltaThreshold: 1,
                    tinyObservedDailyProfitWindow: 2,
                }
                Vision.setTradingTimeInterval(code, Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#tradingInterval], Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#precisionInterval], codeStartTime[0], codeStartTime[1], codeStartTime[2])
                const setFutureIntervalListener = () => {
                        Vision.setTradingTimeInterval(code, Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#tradingInterval], Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#precisionInterval], codeStartTime[0], codeStartTime[1], codeStartTime[2], true)
                }
                window.addEventListener(Vision.PriceAnalysis.EVENT_NAMES.setFutureInterval, setFutureIntervalListener)
                if (isTinyCode) {
                    window.addEventListener(Vision.PriceAnalysis.EVENT_NAMES.tinyExit, () => {
                        const record = {
                            target: {
                                nodeValue: String(window.idaStockVision.priceStore.marketHighLowRange.currentPrice.price)
                            }
                        }
                        if (window.idaStockVision.positionIn[code] === Vision.PriceAnalysis.IN) {
                            // if condition is necessary to make sure we do not trigger tiny codes that are out -> in, via regular flag on current price
                            this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true)
                        }
                    })
                }
                window.addEventListener(Vision.PriceAnalysis.EVENT_NAMES.destroyCode, (/** @type{CustomEvent} */customEvent) => {
                    const eventCode = customEvent.detail.code
                    if (eventCode === code) {
                        if (window.idaStockVision.mutationObservers[code] && window.idaStockVision.mutationObservers[code].disconnect) {
                            window.idaStockVision.mutationObservers[code].disconnect()
                        }
                        delete window.idaStockVision.positionIn[code]
                        window.removeEventListener(Vision.PriceAnalysis.EVENT_NAMES.setFutureInterval, setFutureIntervalListener)
                        clearInterval(window.idaStockVision.intervalInspectorInstance[code])
                        clearTimeout(window.idaStockVision.timeoutInspectorInstance[code])
                        window.idaStockVision.timeoutInspectorInstance[code] = undefined
                        window.idaStockVision.intervalInspectorInstance[code] = undefined
                    }
                })
            }

            try {
                window.idaStockVision.serverUrl = window.idaStockVision.server.production 
                    ? window.idaStockVision.server.production.cloud
                    : window.idaStockVision.server.development.cloud
                window.idaStockVision.localServerUrl = window.idaStockVision.server.production
                    ? window.idaStockVision.server.production.local
                    : window.idaStockVision.server.development.local
                window.idaStockVision.notificationServerUrl = window.idaStockVision.server.production
                    ? window.idaStockVision.server.production.cloud
                    : window.idaStockVision.server.development.cloud
                window.idaStockVision.notificationInProgress[code] = true
                const primaryCode = Vision.PriceAnalysis.primaryCode(code)
                const resp = await Vision.statusHTTP(code, false)
                const data = await resp.json()
                switch(resp.status) {
                    case 200:
                        window.idaStockVision.positionIn[code] = false
                        window.idaStockVision.priceStore.currentPosition[code].position = false
                        break
                    case 201:
                        window.idaStockVision.positionIn[code] = true
                        window.idaStockVision.priceStore.currentPosition[code].position = true
                        break
                    default:
                }
                if (code in data && data[code].date && data[code].price) {
                    window.idaStockVision.priceStore.currentPosition[code].date = data[code]?.date
                    window.idaStockVision.priceStore.currentPosition[code].epochDate = Date.parse(data[code]?.date)
                    window.idaStockVision.priceStore.currentPosition[code].price = data[code]?.price
                    window.idaStockVision.priceStore.currentPosition[code].originalPrice = data[code]?.originalPrice
                    window.idaStockVision.priceStore.currentPosition[code].profitChunkPrice  = data[code]?.profitChunkPrice 
                }
                if (
                    primaryCode in data && 
                    'peakValleyHistory' in data[primaryCode] && 
                    window.idaStockVision.priceStore.peakValleyHistory.length === 0
                ) {
                    /** @type {PriceHistory[]} */
                    const addedFlagsMap = data[primaryCode].peakValleyHistory.map((item) => {
                        if (!('flags' in item)) {
                            item.flags = []
                        }
                        return item
                    })
                    window.idaStockVision.priceStore.peakValleyHistory.push(...addedFlagsMap)
                }
                // if (Vision.PriceAnalysis.isIntraProfitPursuit(code)) {
                //     window.idaStockVision.priceStore.marketHighLowRange.eventTarget.addEventListener('low', () => {
                //         const tinyStartTime = new Date()
                //         tinyStartTime.setHours(...Vision.PriceAnalysis.tinyStartTime(false), 0)
                //         if (Date.now() >= tinyStartTime.getTime()) {
                //             let actionToTake
                //             const position = window.idaStockVision.priceStore.currentPosition[code].position
                //             const time = window.idaStockVision.settings[code].intraLowEntry
                //             if (position === Vision.PriceAnalysis.OUT) {
                //                 actionToTake = Vision.PriceAnalysis.ACTION.IN
                //                 window.clearTimeout(window.idaStockVision.settings[code].intraTimeoutInstance)
                //                 window.idaStockVision.settings[code].intraTimeoutInstance = window.setTimeout(() => {
                //                     const record = {
                //                         target: {
                //                             nodeValue: String(window.idaStockVision.priceStore.lastPrice.price)
                //                         }
                //                     }
                //                     if (window.idaStockVision.lastNotificationSent[code] 
                //                         && 'action' in window.idaStockVision.lastNotificationSent[code]
                //                         && window.idaStockVision.lastNotificationSent[code].action === actionToTake
                //                     ) {
                //                         /* to handle the edge case where event is triggered after vision sent notification
                //                          but Trade has not executed/confirmed with [CS] */
                //                         return
                //                     }
                //                     this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true, true)
                //                 }, time * Vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS)
                //             }
                //         }
                //     })
                //     window.idaStockVision.priceStore.marketHighLowRange.eventTarget.addEventListener('high', () => {
                //         const tinyStartTime = new Date()
                //         tinyStartTime.setHours(...Vision.PriceAnalysis.tinyStartTime(false), 0)
                //         if (Date.now() >= tinyStartTime.getTime()) {
                            
                //             const position = window.idaStockVision.priceStore.currentPosition[code].position
                //             const time = position === Vision.PriceAnalysis.OUT
                //                 ? window.idaStockVision.settings[code].intraHighEntry
                //                 : window.idaStockVision.settings[code].intraHighExit
                //             const actionToTake = position === Vision.PriceAnalysis.OUT ? Vision.PriceAnalysis.ACTION.IN : Vision.PriceAnalysis.ACTION.OUT
                //             if (position === Vision.PriceAnalysis.IN) {
                //             }
                //             if (position === Vision.PriceAnalysis.OUT && window.idaStockVision.settings[code].intraTimeoutInstance !== undefined) {
                //                 return
                //             }
                //             window.clearTimeout(window.idaStockVision.settings[code].intraTimeoutInstance)
                //             window.idaStockVision.settings[code].intraTimeoutInstance = window.setTimeout(() => {
                //                 const record = {
                //                     target: {
                //                         nodeValue: String(window.idaStockVision.priceStore.lastPrice.price)
                //                     }
                //                 }
                //                 if (window.idaStockVision.lastNotificationSent[code] 
                //                     && 'action' in window.idaStockVision.lastNotificationSent[code]
                //                     && window.idaStockVision.lastNotificationSent[code].action === actionToTake
                //                 ) {
                //                     /* to handle the edge case where event is triggered after vision sent notification
                //                         but Trade has not executed/confirmed with [CS] */
                //                     return
                //                 }
                //                 this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true, true)
                //             }, time * Vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS)
                //         }
                //     })
                // }
                window.idaStockVision.notificationInProgress[code] = false
            } catch (error) {
                console.log('Ida Trader Bot - TRADER SETUP ERROR', error)
            }
        }
        /**
         * 
         * @param {string} tokenOrStockCode 
         * @param {string} messageBody 
         * @param {number} currentPrice 
         * @param {Action} action 
         * @param {number | string} anchorPrice 
         * @param {string} confirmationLink 
         * @param {TradeCheckResponse | {}} otherBodyParams 
         * @returns {Promise<void>}
         */
        static async sendNotification(tokenOrStockCode, messageBody = 'manual confirmation', currentPrice, action, anchorPrice, confirmationLink, otherBodyParams = {}) {
            const lastNotification = window.idaStockVision.lastNotificationSent[tokenOrStockCode]
            const isProfitChunkExit = action === Vision.PriceAnalysis.ACTION.OUT && 'profitChunk' in otherBodyParams && otherBodyParams.profitChunk.isValid
            const actionText = isProfitChunkExit ? Vision.PriceAnalysis.ACTION.PROFIT_OUT : action
            const priceDifferencePercentage = 'currentPrice' in lastNotification
                ? Vision.percentageDelta(lastNotification.currentPrice, currentPrice) 
                : 0
            const percentageThreshold = 5
            const notificationSubject = `${tokenOrStockCode} - Get [${actionText.toUpperCase()}] (${currentPrice})`
            const httpPostBody = {}
            const sameActionAsLast = 'action' in lastNotification 
                ? lastNotification.action === action 
                : false
            // only useful when doing manual buy/sell execution
            const percentageThresholdReached = priceDifferencePercentage >= percentageThreshold
            const sameAnchorPriceAsLastNotificationAnchorPrice = 'anchorPrice' in lastNotification
                ? anchorPrice === lastNotification.anchorPrice
                : true
            const experimentMode = window.idaStockVision.settings[tokenOrStockCode].experiment === true
            let currentStatus
            switch (window.idaStockVision.positionIn[tokenOrStockCode]) {
                case true:
                    currentStatus = Vision.PriceAnalysis.ACTION.IN
                    break
                case false:
                    currentStatus = Vision.PriceAnalysis.ACTION.OUT
            }
            const sameActionAsCurrentStatus = currentStatus === action

            if (window.idaStockVision.notificationInProgress[tokenOrStockCode] 
                || sameActionAsCurrentStatus
                || sameActionAsLast
            ) {
                return
            }

            try {
                window.idaStockVision.notificationInProgress[tokenOrStockCode] = true
                httpPostBody.message = messageBody
                httpPostBody.subject = notificationSubject
                httpPostBody.code = tokenOrStockCode
                httpPostBody.primaryCode =  Vision.PriceAnalysis.primaryCode(tokenOrStockCode)
                httpPostBody.action = action
                httpPostBody.currentPrice = currentPrice
                httpPostBody.confirmationLink = confirmationLink
                Object.entries(otherBodyParams).forEach((item) => httpPostBody[item[0]] = item[1])
                
                /** @type RequestInit */
                const httpOptions = {
                    method: 'POST',
                    mode: 'cors',
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(httpPostBody),
                }

                const cloudServerRequest = fetch(`${window.idaStockVision.serverUrl}/trader/notify`, httpOptions)
                const localServerRequest = () => {
                    if (experimentMode) {
                        // we do not want to auto trade in experiment mode
                        return Promise.resolve()
                    }
                    return fetch(`${window.idaStockVision.localServerUrl}/trader/notify`, httpOptions)
                }
                const resp = await Promise.allSettled([cloudServerRequest,localServerRequest()])
                // const data = await resp[0].value.json()
                if (experimentMode) {
                    let experimentLink = Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(tokenOrStockCode) 
                        ?  confirmationLink.replace('/profitChunk', '') 
                        : confirmationLink
                    // auto confirm in experiment mode
                    fetch(`${experimentLink}`, {
                        method: 'GET',
                        mode: 'cors',
                    })
                }
                if (action === Vision.PriceAnalysis.ACTION.OUT) {
                    Vision.addReport('message' in lastNotification ? lastNotification.message : undefined, messageBody)
                }
                window.idaStockVision.lastNotificationSent[tokenOrStockCode] = {
                    tokenOrStockCode, 
                    message: messageBody,
                    currentPrice,
                    action,
                    anchorPrice,
                    isProfitChunkExit
                }
                window.idaStockVision.notificationInProgress[tokenOrStockCode] = false
                new Notification(notificationSubject, {body: messageBody})
                Vision.positionStatusPolling(tokenOrStockCode, true)
            } catch (error) {
                console.log('Ida Trader Bot - NOTIFY ERROR', error)
            }
        }
        /**
         * 
         * @param {string} message 
         * @param {string} subject 
         * @param {string} tabCode 
         */
        static notify = async (message, subject = Vision.constants.notification.subjectGeneral, tabCode = window.idaStockVision.code) => {
            try {
                let tabSubject = `${subject} (${tabCode})`
                const queryParams = new URLSearchParams()
                queryParams.set('subject', tabSubject)
                queryParams.set('message', message)
                fetch(`${window.idaStockVision.notificationServerUrl}${Vision.constants.serverApi.notify}?${queryParams.toString()}`, {
                    method: 'POST',
                })
            } catch (error) {
                
            }
        }
        /**
         * 
         * @param {CurrentPrice} currentPrice 
         * @param {PriceHistory | undefined} peakValleyDetected 
         * @param {IntervalFlags} intervalFlag 
         * @param {boolean} isIntraOrTiny 
         */
        updatePrices(currentPrice, peakValleyDetected, intervalFlag, isIntraOrTiny = false) {
            try {
                const priceStore = window.idaStockVision.priceStore

                if (priceStore.lastPrice?.price !== currentPrice.price) {
                    priceStore.previousLastPrice = priceStore.lastPrice
                    priceStore.lastPrice = currentPrice
                }

                if (peakValleyDetected !== undefined && isIntraOrTiny === false) {
                    priceStore.peakValleyHistory.push(peakValleyDetected)
                    this.addIntervalFlagToPeakValleyDetectedOrCurrentPrice(this.#code, peakValleyDetected, intervalFlag)
                }
            } catch (error) {
                console.log('Ida Trader Bot - UPDATE PRICES', error)
            }
        }

        /**
         * 
         * @param {string} code 
         * @param {number[]} intervals 
         * @param {number | undefined} intervalInSeconds 
         * @param {number} startHour 
         * @param {number} startMinute 
         * @param {number} startSeconds 
         * @param {boolean} forTomorrow 
         */
        static tradingTimeInterval(code, intervals, intervalInSeconds, startHour = 0, startMinute = 0, startSeconds = 0, forTomorrow = false) {
            if (intervalInSeconds === undefined) {
                return
            }
            let today = new Date()
            today.setHours(0,0,0,0)
            if (forTomorrow) {
                const tomorrowEpoch = today.getTime() + Vision.PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS
                today.setTime(tomorrowEpoch)
                clearInterval(window.idaStockVision.intervalInspectorInstance[code])
                window.idaStockVision.intervalInspectorInstance[code] = undefined
                window.idaStockVision.timeoutInspectorInstance[code] = undefined
            }
            const [endHour, endMinute, endSecond] = window.idaStockVision.tradingEndTime
            const stopTime = new Date(today).setHours(endHour, endMinute, endSecond, 0)
            const startTime = new Date(today).setHours(startHour,startMinute,startSeconds,0)
            const createTimeIntervals = (start, stop) => {
                const interval = start+intervalInSeconds
                // console.log(start, stop)
                !intervals.includes(interval) && interval < stopTime ?  intervals.push(interval) : null
                if (interval <= stop) {
                    createTimeIntervals(interval, stop)
                }
            }

            if (intervalInSeconds >= Vision.PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS) {
                const isWholeNumber = intervalInSeconds % Vision.PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS === 0
                const millisecondsInDays = intervalInSeconds / Vision.PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS
                if (!isWholeNumber) {
                    throw new Error('trading interval must be an absolute day amount in milliseconds')
                }
                const todayIsAnInterval =  Vision.PriceAnalysis.confirmDateInMultipleDaysInterval(millisecondsInDays, today).confirmed
                if (isWholeNumber && todayIsAnInterval) {
                    /* this is important for >= 1 day(s) intervals cause of edge case of a high startime price and low endtime price.
                    this will enhance a better accurate anchoring for the next interval and an extra opportunity to get in/out
                    at the end of the day */
                    const lastIntervalForTheDay = new Date(stopTime - (2 * Vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS)).setSeconds(0,0)
                    intervals.push(startTime, lastIntervalForTheDay)
                }
                return
            }

            !intervals.includes(startTime) ?  intervals.push(startTime) : null
            createTimeIntervals(startTime, stopTime)
        }

        /**
         * 
         * @param {number[]} intervals 
         * @returns {Map<string, TradingIntervalInspection>}
         */
        static tradingTimeIntervalForPeakDetection(intervals) {
            let timeKeysWithFlags = new Map()
            intervals.forEach((item, index) => {
                const hourMinuteString = Vision.PriceAnalysis.dateStringFormat(item)
                timeKeysWithFlags.set(hourMinuteString, {
                    peakCaptured: false,
                    valleyCaptured: false,
                    currentPriceExecuted: false,
                    epochDate: item,
                    // 1 minute after interval time
                    inspectionEpochDate: item + Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[Vision.PriceAnalysis.TRADING_INTERVAL.oneMinute], 
                    hourMinute: hourMinuteString,
                    index,
                    peakPrice: undefined,
                    valleyPrice: undefined,
                    currentPrice: undefined,
                })
            })

            return timeKeysWithFlags
        }

        /**
         * 
         * @param {number[]} intervals 
         * @returns {Map<string, PrecisionIntervalInspection>}
         */
        static precisionTimeIntervalForPricePrecision(intervals) {
            /** @type {Map<string, PrecisionIntervalInspection>} */
            let timeKeysWithFlags = new Map()
            intervals.forEach((item, index) => {
                if (index === 0) {
                    // we need to exclude all start times to avoid the precision logic happening in the edge case of multiple days interval that has no
                    // trading interval on a given day or else precision interval will run at 9:31 unhinged for a minute 
                    return
                }
                const hourMinuteString = Vision.PriceAnalysis.dateStringFormat(item)
                timeKeysWithFlags.set(hourMinuteString, {
                    currentPriceExecuted: false,
                    epochDate: item,
                    // 1 minute after interval time
                    inspectionEpochDate: item + Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[Vision.PriceAnalysis.TRADING_INTERVAL.oneMinute], 
                    hourMinute: hourMinuteString,
                    index,
                    currentPrices: [],
                    peakCurrentPrice: undefined,
                    lastCurrentPrice: undefined,
                })
            })

            return timeKeysWithFlags
        }

        /**
         *  
         * @param {string} code 
         * @param {number | undefined} tradingIntervalInSeconds 
         * @param {number | undefined} precisionIntervalInSeconds 
         * @param {number} startHour 
         * @param {number} startMinute 
         * @param {number} startSeconds 
         * @param {boolean} forTomorrow 
         */
        static setTradingTimeInterval(code, tradingIntervalInSeconds, precisionIntervalInSeconds, startHour, startMinute, startSeconds, forTomorrow = false) {
            let tradingIntervalsBag = []
            let precisionIntervalsBag = []
            Vision.tradingTimeInterval(code, tradingIntervalsBag, tradingIntervalInSeconds, startHour, startMinute, startSeconds, forTomorrow)
            Vision.tradingTimeInterval(code, precisionIntervalsBag, precisionIntervalInSeconds, startHour, startMinute, startSeconds, forTomorrow)
            window.idaStockVision.priceStore.priceTimeIntervalsToday[code] = Vision.tradingTimeIntervalForPeakDetection(tradingIntervalsBag)
            window.idaStockVision.priceStore.precisionTimeIntervalsToday[code] = Vision.precisionTimeIntervalForPricePrecision(precisionIntervalsBag)
            if (Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(code)) {
                const priceTimeIntervalsToday = window.idaStockVision.priceStore.priceTimeIntervalsToday[code]
                const precisionTimeIntervalsToday = window.idaStockVision.priceStore.precisionTimeIntervalsToday[code]
                // TO-DO make this universal for crypto and non crypto
                // const contextDate = new Date(priceTimeIntervalsToday.get('9:31').epochDate)
                // contextDate.setHours(...Vision.PriceAnalysis.tradingStartTime(false,undefined,1),0)
                // Array.from(priceTimeIntervalsToday.values()).forEach(item => {
                //     if (item.epochDate !== contextDate.getTime()) {
                //         priceTimeIntervalsToday.delete(item.hourMinute)
                //     }
                // })
                priceTimeIntervalsToday.clear()

                // Array.from(precisionTimeIntervalsToday.values()).forEach(item => {
                //     if (item.epochDate <= contextDate.getTime()) {
                //         precisionTimeIntervalsToday.delete(item.hourMinute)
                //     }
                // })
            }
            Vision.trackProcess('tradingInterval', code)
        }

        /**
         * 
         * @param {string} code 
         * @param {PriceHistory | CurrentPrice} peakValleyDetectedOrCurrentPrice 
         * @param {IntervalFlags} intervalFlag
         */
        addIntervalFlagToPeakValleyDetectedOrCurrentPrice(code, peakValleyDetectedOrCurrentPrice, intervalFlag) {
            if (Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[intervalFlag] === undefined) {
                return
            }
            const priceStore = window.idaStockVision.priceStore
            const isPeakValley = 'type' in peakValleyDetectedOrCurrentPrice && ['peak','valley'].includes(peakValleyDetectedOrCurrentPrice.type)
            const timeFormatString = Vision.PriceAnalysis.dateStringFormat(peakValleyDetectedOrCurrentPrice.date)
            const tradingIntervalMatch = priceStore.priceTimeIntervalsToday[code].has(timeFormatString)
            const precisionIntervalMatch = priceStore.precisionTimeIntervalsToday[code].has(timeFormatString)
            const codeSettings = window.idaStockVision.settings[code]
            const currentPosition = priceStore.currentPosition[code]
            
            if (tradingIntervalMatch === true) {
                const tradingIntervalSettings = priceStore.priceTimeIntervalsToday[code].get(timeFormatString)
                
                if (isPeakValley) {
                    /* scenarios to cover (done)                  
                     * CP => currentPrice, CCP => currentCurrentPrice, CPE => currentPriceExecuted, V => valley, P => peak.
                     * CPE only, CP === P, CP === V, CPE && [P === CCP], CPE && [V === CCP], CPE && [P !== CCP], CPE && [V !== CCP]  
                     */
                    const currentPrice = this.#mutationCurrentPrice
                    const currentPriceIsPeakValleyDetected = currentPrice.price === peakValleyDetectedOrCurrentPrice.price &&
                        currentPrice.date === peakValleyDetectedOrCurrentPrice.date
                    const record = {
                        target: {
                            nodeValue: String(currentPrice.price)
                        }
                    }
                    switch(peakValleyDetectedOrCurrentPrice.type) {
                        case 'peak':
                            if (!tradingIntervalSettings.peakCaptured) {
                                peakValleyDetectedOrCurrentPrice.flags.push(intervalFlag)
                                tradingIntervalSettings.peakCaptured = true
                                tradingIntervalSettings.peakPrice = peakValleyDetectedOrCurrentPrice.price
                                // clone into opposite type
                                const clone = {...peakValleyDetectedOrCurrentPrice}
                                clone.type = 'valley'
                                priceStore.peakValleyHistory.push(clone)
                                tradingIntervalSettings.valleyCaptured = true
                                tradingIntervalSettings.valleyPrice = peakValleyDetectedOrCurrentPrice.price
                                if (!currentPriceIsPeakValleyDetected || tradingIntervalSettings.currentPriceExecuted) {
                                    // to avoid double processing when current price === peakvalleyDetected[peal/valley is detected]
                                    // also to process when peak/valley detected after currentPriceExecuted === true
                                    this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true)
                                }
                            }
                            break;
                        case 'valley':
                            if (!tradingIntervalSettings.valleyCaptured) {
                                peakValleyDetectedOrCurrentPrice.flags.push(intervalFlag)
                                tradingIntervalSettings.valleyCaptured = true
                                tradingIntervalSettings.valleyPrice = peakValleyDetectedOrCurrentPrice.price
                                // clone into opposite type
                                const clone = {...peakValleyDetectedOrCurrentPrice}
                                clone.type = 'peak'
                                priceStore.peakValleyHistory.push(clone)
                                tradingIntervalSettings.peakCaptured = true
                                tradingIntervalSettings.peakPrice = peakValleyDetectedOrCurrentPrice.price
                                if (!currentPriceIsPeakValleyDetected || tradingIntervalSettings.currentPriceExecuted) {
                                    // to avoid double processing when current price === peakvalleyDetected[peal/valley is detected]
                                    // also to process when peak/valley detected after currentPriceExecuted === true
                                    this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true)
                                }
                            }
                            break;
                        default:
                    }
                }

                if (!isPeakValley && !tradingIntervalSettings.currentPriceExecuted) {
                    // will only execute on trading interval once
                    peakValleyDetectedOrCurrentPrice.flags.push(intervalFlag, Vision.PriceAnalysis.TRADING_FLAGS.REGULAR)
                    tradingIntervalSettings.currentPriceExecuted = true
                    tradingIntervalSettings.currentPrice = peakValleyDetectedOrCurrentPrice
                }
            }

            if (precisionIntervalMatch === true && !isPeakValley) {
                // Allow all price movements within the minute of the precision interval match to maximize chances of having precision execution
                const precisionIntervalSettings = priceStore.precisionTimeIntervalsToday[code].get(timeFormatString)
                if (precisionIntervalMatch && !tradingIntervalMatch) {
                    // we do not want precision interval execution within the trading interval time but want to see the current prices data
                    peakValleyDetectedOrCurrentPrice.flags.push(intervalFlag, Vision.PriceAnalysis.TRADING_FLAGS.PRECISION)
                }

                precisionIntervalSettings.currentPriceExecuted = true
                precisionIntervalSettings.currentPrices.push(peakValleyDetectedOrCurrentPrice)
                precisionIntervalSettings.lastCurrentPrice = peakValleyDetectedOrCurrentPrice.price
                
                // set tiny lowest point amont precision intervals
                if (Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(code)) {
                    const tinyStartTime = new Date().setHours(...Vision.PriceAnalysis.tinyStartTime(),0)
                    const codePrecisionIntervals = priceStore.precisionTimeIntervalsToday[code]
                    const codePrecionIntervalValues = Array.from(codePrecisionIntervals.values())
                    const precisionToEvaluate = codePrecionIntervalValues[precisionIntervalSettings.index - 1]
                    const todayMidnight = new Date().setHours(0,0,0,0)
                    const precisionLow = priceStore.marketHighLowRange.precisionLow
                    const precisionHigh = priceStore.marketHighLowRange.precisionHigh
                    const postStartTimePrecisionLow = priceStore.marketHighLowRange.postStartTimePrecisionLow
                    const postStartTimePrecisionHigh = priceStore.marketHighLowRange.postStartTimePrecisionHigh
                    const postCurrentPositionLow = priceStore.marketHighLowRange.postCurrentPositionLow
                    const postCurrentPositionHigh = priceStore.marketHighLowRange.postCurrentPositionHigh
                    if (postStartTimePrecisionLow !== undefined && postStartTimePrecisionLow.epochDate < todayMidnight) {
                        priceStore.marketHighLowRange.precisionLow = undefined
                        priceStore.marketHighLowRange.precisionHigh = undefined
                        priceStore.marketHighLowRange.postStartTimePrecisionLow = undefined
                        priceStore.marketHighLowRange.postStartTimePrecisionHigh = undefined
                        priceStore.marketHighLowRange.postCurrentPositionLow = undefined
                        priceStore.marketHighLowRange.postCurrentPositionHigh = undefined
                    }
                    if (precisionToEvaluate !== undefined) {
                        
                        if (precisionToEvaluate.epochDate > tinyStartTime) {
                            if (postStartTimePrecisionLow === undefined 
                                || precisionToEvaluate.lastCurrentPrice < postStartTimePrecisionLow.price
                            ) {
                                priceStore.marketHighLowRange.postStartTimePrecisionLow = {
                                    price: precisionToEvaluate.lastCurrentPrice,
                                    epochDate: precisionToEvaluate.epochDate,
                                    date: new Date(precisionToEvaluate.epochDate).toISOString()
                                }
                            }
        
                            if (postStartTimePrecisionHigh === undefined 
                                || precisionToEvaluate.lastCurrentPrice > postStartTimePrecisionHigh.price
                            ) {
                                priceStore.marketHighLowRange.postStartTimePrecisionHigh = {
                                    price: precisionToEvaluate.lastCurrentPrice,
                                    epochDate: precisionToEvaluate.epochDate,
                                    date: new Date(precisionToEvaluate.epochDate).toISOString()
                                }
                            }
        
                            if (precisionToEvaluate.epochDate > currentPosition.epochDate) {
                                if (postCurrentPositionLow === undefined 
                                    || precisionToEvaluate.lastCurrentPrice < postCurrentPositionLow.price
                                ) {
                                    priceStore.marketHighLowRange.postCurrentPositionLow = {
                                        price: precisionToEvaluate.lastCurrentPrice,
                                        epochDate: precisionToEvaluate.epochDate,
                                        date: new Date(precisionToEvaluate.epochDate).toISOString()
                                    }
                                }
            
                                if (postCurrentPositionHigh === undefined 
                                    || precisionToEvaluate.lastCurrentPrice > postCurrentPositionHigh.price
                                ) {
                                    priceStore.marketHighLowRange.postCurrentPositionHigh = {
                                        price: precisionToEvaluate.lastCurrentPrice,
                                        epochDate: precisionToEvaluate.epochDate,
                                        date: new Date(precisionToEvaluate.epochDate).toISOString()
                                    }
        
                                    // const downTrendProbability = Vision.trendProbability(code, false) > 0.5
                                    // const profitFromPosition = Vision.percentageDelta(currentPosition.price, priceStore.marketHighLowRange.postCurrentPositionHigh.price, true)
            
                                    // if (currentPosition.position === Vision.PriceAnalysis.IN && downTrendProbability && profitFromPosition >= 0.4) {
                                    //     priceStore.marketHighLowRange.eventTarget.dispatchEvent(new Event('high'))
                                    //     console.log('high')
                                    // }
                                }
        
                            }
                        }
    
                        if (precisionLow === undefined 
                            || precisionToEvaluate.lastCurrentPrice < precisionLow.price
                        ) {
                            priceStore.marketHighLowRange.precisionLow = {
                                price: precisionToEvaluate.lastCurrentPrice,
                                epochDate: precisionToEvaluate.epochDate,
                                date: new Date(precisionToEvaluate.epochDate).toISOString()
                            }
                        }
        
                        if (precisionHigh === undefined 
                            || precisionToEvaluate.lastCurrentPrice > precisionHigh.price
                        ) {
                            priceStore.marketHighLowRange.precisionHigh = {
                                price: precisionToEvaluate.lastCurrentPrice,
                                epochDate: precisionToEvaluate.epochDate,
                                date: new Date(precisionToEvaluate.epochDate).toISOString()
                            }
                            
                            // if (currentPosition.position === Vision.PriceAnalysis.OUT 
                            //     && priceStore.marketHighLowRange.precisionLowToPrecisionHighDelta >= codeSettings.tinyObservedDailyProfitWindow
                            // ) {
                            //     // do nothing
                            // } else {
                            //     priceStore.marketHighLowRange.eventTarget.dispatchEvent(new Event('high'))
                            //     console.log('high')
                            // }
                        }
    
                    }
                }

                // precisionIntervalSettings.peakCurrentPrice = precisionIntervalSettings.peakCurrentPrice !== undefined
                //     ? peakValleyDetectedOrCurrentPrice.price > precisionIntervalSettings.peakCurrentPrice.price
                //         ? peakValleyDetectedOrCurrentPrice
                //         : precisionIntervalSettings.peakCurrentPrice
                //     : peakValleyDetectedOrCurrentPrice
            }
        }

        /**
         * 
         * @param {string} code 
         * @param {Map<string, TradingIntervalInspection>} intervalBag 
         * @param {number} intervalSeconds  
         */
        tradingIntervalInspector(code, intervalBag, intervalSeconds) {
            try {
                const now = Date.now()
                const intervalForNow = Array.from(intervalBag.values())
                    .filter((item) => item.epochDate < now)
                    .at(-1)
                if (intervalForNow === undefined) {
                    window.idaStockVision.timeoutInspectorInstance[code] = undefined
                    return 
                }
                const intervalKey = intervalForNow.hourMinute
                const currentPrice = window.idaStockVision.priceStore.marketHighLowRange.currentPrice
                const interval = intervalBag.get(intervalKey)
                const peakValleyCaptured = [interval.peakCaptured, interval.valleyCaptured].every((item) => item === true)
                const currentTimePriceExecuted = interval.currentPriceExecuted === true
                const tradingInterval = window.idaStockVision.settings[code].tradingInterval
                const record = {
                    target: {
                        nodeValue: String(currentPrice.price)
                    }
                }
                
                if (!peakValleyCaptured) {
                    const closestPeakValleyToNow = window.idaStockVision.priceStore.peakValleyHistory
                    .filter((item) => {
                        return 'epochDate' in item  && (item.epochDate >= interval.epochDate)
                    }).sort((a,b) => {
                        // ascending date
                        if (a.epochDate < b.epochDate) {
                            return -1
                        }
                        if (a.epochDate === b.epochDate) {
                            return 0
                        }
                        return 1
                    })

                    
                    const closestPeaksToNow = closestPeakValleyToNow.filter((item) => {
                        return item.type === Vision.PriceAnalysis.PEAK
                    })
                    const closestValleysToNow = closestPeakValleyToNow.filter((item) => {
                        return item.type === Vision.PriceAnalysis.VALLEY
                    })
                    const firstPeakAndValley = [closestPeaksToNow.at(0), closestValleysToNow.at(0)]
                    const allItemsAreUndefined = firstPeakAndValley.every(item => item === undefined)
                    const someItemsAreUndefined = firstPeakAndValley.some(item => item === undefined)
                    // if peak & valley is empty retry again in one minute
                    // if one or the other is empty, clone it for the one thats missing
                    if (allItemsAreUndefined) {
                        // explore using the current price executed at the time of the interval if this does not work well
                        window.setTimeout(() => {
                            this.tradingIntervalInspector(code, intervalBag, intervalSeconds)
                        }, Vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS)

                        return
                    }

                    if (!allItemsAreUndefined && someItemsAreUndefined) {
                        const anchorNotEmpty = firstPeakAndValley.filter(item => item !== undefined)
                        const localTypeToClone = anchorNotEmpty[0].type === Vision.PriceAnalysis.PEAK ? Vision.PriceAnalysis.VALLEY : Vision.PriceAnalysis.PEAK
                        const clone = {...anchorNotEmpty[0]}
                        clone.type = localTypeToClone
                        window.idaStockVision.priceStore.peakValleyHistory.push(clone)
                        firstPeakAndValley.push(clone)
                    }
                    firstPeakAndValley.forEach((item) => {
                        if (item === undefined) {
                            console.log('peak or valley is undefined')
                            return
                        }
                        if (item && !item.flags.includes(tradingInterval)) {
                            item.flags.push(tradingInterval)
                        }
                        interval[`${item.type}Captured`] = true
                        interval[`${item.type}Price`] = item.price
                        console.log(`inspector: closest ${item.type} flagged`)
                    })

                    this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true)
                    interval.currentPriceExecuted = true
                    console.log('inspector: peak/valley flagged & interval time price execution completed')
                }


                if (!currentTimePriceExecuted) {
                    this.mutationObserverCallback(/** @type{MutationRecord[]}*/ ([record]), undefined, true)
                    interval.currentPriceExecuted = true
                    console.log('inspector: interval time price execution completed')
                }


                // if (window.idaStockVision.intervalInspectorInstance[code] === undefined) {
                //     window.idaStockVision.intervalInspectorInstance[code] = window.setInterval(() => {
                //         this.tradingIntervalInspector(code, intervalBag, intervalSeconds)
                //     }, intervalSeconds)
                // }

                console.log('inspector: check completed')
                window.idaStockVision.timeoutInspectorInstance[code] = undefined
            } catch (error) {
                console.log('Ida Trader Bot - TRADING INTERVAL INSPECTOR', error)
            }
            
            
        }

        /**
         * 
         * @param {string} code 
         * @param {Map<string, TradingIntervalInspection>} tradingIntervalBag 
         * @param {number} tradingIntervalSeconds 
         * @param {Map<string, PrecisionIntervalInspection>} precisionIntervalBag 
         * @param {number} precisionIntervalSeconds 
         */
        runTradingIntervalInspector(code, tradingIntervalBag, tradingIntervalSeconds, precisionIntervalBag, precisionIntervalSeconds) {
            // check date and time
            // make sure now is not beyond trading end time
            // find/get closest time > now that needs to be checked
            // calculate the milliseconds needed to run the check
            // setTimeout with the seconds needed
            const today = new Date()
            const nowEpochDate = today.getTime()
            const [startHour, startMinute, startSeconds] = window.idaStockVision.tradingStartTime
            /** @type {TradingIntervalInspection[]} */
            const intervalBagValues = Array.from(tradingIntervalBag.values())
            if (intervalBagValues.length === 0) {
                const tradingIntervalProcessTracker = window.idaStockVision.processTracker.tradingInterval[code]
                const tradingIntervalProcessDate = Number.isFinite(tradingIntervalProcessTracker) 
                    ? new Date(tradingIntervalProcessTracker)
                    : today
                if (today.getDate() !== tradingIntervalProcessDate.getDate()) {
                    Vision.setTradingTimeInterval(code, tradingIntervalSeconds, precisionIntervalSeconds, startHour, startMinute, startSeconds)
                }
                return
            }
            const firstIntervalItem = intervalBagValues[0]
            const firstIntervalItemDate = new Date(firstIntervalItem.epochDate)
            // check the interval bag has todays date and reset the interval bag otherwise (after weekend, public holidays, etc)
            if (firstIntervalItemDate.getDate() !== today.getDate()) {
                Vision.setTradingTimeInterval(code, tradingIntervalSeconds, precisionIntervalSeconds, startHour, startMinute, startSeconds)
                return
            }

            if (window.idaStockVision.timeoutInspectorInstance[code] === undefined) {
                const inspectionTimeForNow = intervalBagValues
                    .filter((item) => item.epochDate > nowEpochDate)
                    .at(0)
                if (inspectionTimeForNow === undefined) {
                    return 
                }
                const inspectionTime = inspectionTimeForNow.inspectionEpochDate
                const timeDifference = inspectionTime - nowEpochDate
                console.log(inspectionTime)
                window.idaStockVision.timeoutInspectorInstance[code] = window.setTimeout(() => {
                    this.tradingIntervalInspector(code, tradingIntervalBag, tradingIntervalSeconds)
                }, timeDifference)
            }

        }

        runTinyExitSetup() {
            const now = new Date()
            const processTracker = window.idaStockVision.processTracker.tinyExit
            const trackerDate = Number.isFinite(processTracker) ? new Date(processTracker) : now
            const idaStockVision = window.idaStockVision
            const isTinyCode = Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(this.#code)
            if (!isTinyCode || trackerDate.getDate() === now.getDate() && idaStockVision.tinyExitTimeoutInstance !== undefined) {
                return
            }
            
            const exitDate = new Date()
            exitDate.setHours(...Vision.PriceAnalysis.tinyExitTime(this.#isCrypto)[0], 0)
            const tradingEndTime = Vision.PriceAnalysis.tradingEndTime(this.#isCrypto)
            const runTime = exitDate.getTime() - now.getTime()
            clearTimeout(idaStockVision.tinyExitTimeoutInstance)
            const callback = () => {
                const timeAtCallback = Date.now()
                const endTime = new Date(now).setHours(...tradingEndTime, 0)
                if (timeAtCallback > endTime) {
                    return
                }
                
                window.dispatchEvent(new CustomEvent(Vision.PriceAnalysis.EVENT_NAMES.tinyExit))
                window.setTimeout(callback, 1000 * 60 * 0.5)
            }
            idaStockVision.tinyExitTimeoutInstance = window.setTimeout(callback, runTime)
            Vision.trackProcess('tinyExit')
            console.log(`will force exit by: ${exitDate.getTime()}`)
        }

        /**
         * 
         * @param {string} code 
         */
        static purgeNotificationLastSent(code) {
            const codeFormatted = Vision.PriceAnalysis.codeFormat(code)
            window.idaStockVision.lastNotificationSent[codeFormatted] = {}
        }

        /**
         * 
         * @param {string} code 
         * @param {number} positionPrice
         */
        static adjustTinyProfitChunkThreshold(code, positionPrice) {
            try {
                if (Vision.PriceAnalysis.isTinyProfitPursuit(code)) {
                    // inputs - code, positionPrice
                    const idaStockVision = window.idaStockVision
                    const observedDailyProfitWindow = idaStockVision.settings[code].tinyObservedDailyProfitWindow
                    const lowToCurrentPositionDelta = Vision.percentageDelta(idaStockVision.priceStore.marketHighLowRange.low.price, positionPrice)
                    const originalProfitChunk = Vision.calculateProfitChunk(idaStockVision.settings[code].profitThreshold)
                    const usableProfitWindow = observedDailyProfitWindow - lowToCurrentPositionDelta
                    if (lowToCurrentPositionDelta !== undefined) {
                        switch(true) {
                            case lowToCurrentPositionDelta >= observedDailyProfitWindow:
                                idaStockVision.settings[code].profitChunkThreshold = 0
                                break
                            case usableProfitWindow < originalProfitChunk:
                                idaStockVision.settings[code].profitChunkThreshold = usableProfitWindow
                                break
                            default:
                                idaStockVision.settings[code].profitChunkThreshold = usableProfitWindow
                        }
                    }
                }
            } catch (error) {
                console.log('Ida Trader Bot - ADJUST TINY PROFITCHUNK THRESHOLD', error)
            }
        }

        static detectAnomaly() {
            try {
                const priceStore = window.idaStockVision.priceStore
                const anomalySettings = priceStore.marketHighLowRange.anomalySettings
                const anomalyThreshold = anomalySettings.triggerThreshold
                const dateStamp = Vision.PriceAnalysis.dateStringFormat(Date.now(), 'YMD')
                const startTime = new Date().setHours(...Vision.PriceAnalysis.marketStartTime(),0)
                const previousClosePriceIsAfterStartTime = priceStore.yesterdayClosePrice?.epochDate >= startTime
                const openPriceIsAfterStartTime = priceStore.openPrice?.epochDate >= startTime
                const lowPriceIsAfterStartTime = priceStore.marketHighLowRange.low?.epochDate >= startTime
                const highPriceIsAfterStartTime = priceStore.marketHighLowRange.high?.epochDate >= startTime
                const allPricesNeededAreAfterStartTime = previousClosePriceIsAfterStartTime && openPriceIsAfterStartTime && lowPriceIsAfterStartTime && highPriceIsAfterStartTime
                if (!window.idaStockVision.cache.has('anomaly')) {
                    window.idaStockVision.cache.set('anomaly', new Map())
                }
                const previousClosePriceToOpenPrice = Vision.percentageDelta(priceStore.yesterdayClosePrice?.price, priceStore.openPrice?.price, true)
                const previousClosePriceToLowPrice = Vision.percentageDelta(priceStore.yesterdayClosePrice?.price, priceStore.marketHighLowRange.low?.price, true)
                const highPriceToLowPrice = priceStore.marketHighLowRange.low?.epochDate > priceStore.marketHighLowRange.high?.epochDate 
                    ? Vision.percentageDelta(priceStore.marketHighLowRange.high?.price, priceStore.marketHighLowRange.low?.price, true)
                    : Infinity
                const lowestDelta = Math.min(previousClosePriceToOpenPrice, previousClosePriceToLowPrice, highPriceToLowPrice)
                const lowestAnchor = Math.min(priceStore.openPrice?.price, priceStore.marketHighLowRange.low?.price)
                const highestAnchor = Math.max(priceStore.yesterdayClosePrice?.price, priceStore.openPrice?.price, priceStore.marketHighLowRange.high?.price)
                const primaryCode = Vision.PriceAnalysis.primaryCode(window.idaStockVision.code)
                const anomalyExists = lowestDelta <= -1 * anomalyThreshold
    
                if (anomalyExists && allPricesNeededAreAfterStartTime && !window.idaStockVision.cache.get('anomaly').has(dateStamp)) {
                    const notificationSubject = `${primaryCode} - Anomaly[${highestAnchor}->${lowestAnchor}](${Vision.decimalPrecision(lowestDelta, 2)}%)`
                    let message = 'Manual assessment from data source & execution needed.\r\n'
                    message = message.concat(`PrevClose: ${priceStore.yesterdayClosePrice.price}\r\n`)
                    message = message.concat(`Open: ${priceStore.openPrice.price}\r\n`)
                    message = message.concat(`Low: ${priceStore.marketHighLowRange.low.price}\r\n`)
                    message = message.concat(`High: ${priceStore.marketHighLowRange.high.price}\r\n`)
                    Vision.notify(
                        message,
                        notificationSubject
                    )
                    new Notification(notificationSubject, {body: message})
                    anomalySettings.anchor = lowestAnchor
                    anomalySettings.preAnchor = highestAnchor
                    window.idaStockVision.cache.get('anomaly').set(dateStamp, false)
                    Vision.executeAnomaly()
                    priceStore.marketHighLowRange.eventTarget.addEventListener('low', Vision.executeAnomaly)
                }

                return anomalyExists
            } catch (error) {
                console.log('Ida Trader Bot - DETECT ANOMALY', error)
            }
        }

        static executeAnomaly() {
            const ymdStamp = Vision.PriceAnalysis.dateStringFormat(Date.now(), 'YMD')
            const priceStore = window.idaStockVision.priceStore
            const primaryCode = Vision.PriceAnalysis.primaryCode(window.idaStockVision.code)
            const code = Vision.PriceAnalysis.codeFormat(`${primaryCode}_anom`)
            const anomalySettings = priceStore.marketHighLowRange.anomalySettings
            const anomalyCache = window.idaStockVision.cache.get('anomaly')
            if (anomalyCache.has(ymdStamp) && !anomalyCache.get(ymdStamp)) {
                window.clearTimeout(anomalySettings.timeoutInstance)
                anomalySettings.timeoutInstance = window.setTimeout(async () => {
                    try {
                        // check the profit window is not gone and unit test in isolation
                        anomalySettings.postAnchor = priceStore.marketHighLowRange.low.price
                        const currentPrice = priceStore.marketHighLowRange.currentPrice
                        if (anomalySettings.netProfitPercentage <= 0.3) {
                            throw new Error('Anomaly opportunity missed')
                        }

                        const httpPostBody = {}
                        httpPostBody.code = code
                        httpPostBody.primaryCode = primaryCode
                        httpPostBody.action = Vision.PriceAnalysis.ACTION.IN
                        httpPostBody.anomaly = anomalySettings
                        httpPostBody.currentPrice = currentPrice
                        // httpPostBody.confirmationLink = confirmationLink
                        
                        /** @type RequestInit */
                        const httpOptions = {
                            method: 'POST',
                            mode: 'cors',
                            headers: {"Content-Type": "application/json"},
                            body: JSON.stringify(httpPostBody),
                        }

                        await fetch(`${window.idaStockVision.localServerUrl}/trader/notify`, httpOptions)
                        anomalyCache.set(ymdStamp, true)
                        priceStore.marketHighLowRange.eventTarget.removeEventListener('low', Vision.executeAnomaly)
                    } catch (error) {
                        const errorMessage = ['Vision - EXECUTE ANOMALY', error.toString()]
                        console.log(...errorMessage)
                        Vision.notify(errorMessage.join('-'), undefined, code)
                    }
                }, anomalySettings.executionMinute * Vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS)
            }

        }

        /**
         * 
         * @param {string} messageEntry 
         * @param {string} messageExit 
         */
        static addReport(messageEntry, messageExit) {
            try {
                const idaStockVision = window.idaStockVision
                /**
                 * 
                 * @param {string} notificationMessage 
                 * @returns 
                 */
                const retrieveData = (notificationMessage) => {
                    //TO-DO use array.find to get the specific data needed as the index order will vary dynamically
                    const message = notificationMessage.split('\n')
                    let anchorPrice, downwardVolatility, link, profitLoss, isProfitChunk
                    anchorPrice = message.find(item => item.toLowerCase().includes('anchor'))
                    downwardVolatility = message.find(item => item.toLowerCase().includes('volatility'))
                    link = message.find(item => item.toLowerCase().includes('link'))
                    profitLoss = message.find(item => item.toLowerCase().includes('gross'))
                    isProfitChunk = message.find(item => item.toLowerCase().includes('profit chunk'))
                    const url = new URL(link.split(': ').at(-1).trim())
                    const date = url.searchParams.get('date')
                    const position = url.searchParams.get('position') === Vision.PriceAnalysis.ACTION.IN ? Vision.PriceAnalysis.IN : Vision.PriceAnalysis.OUT
                    const price = Number(url.searchParams.get('price'))
                    const code = url.searchParams.get('code')
                    anchorPrice = anchorPrice !== undefined ? Number(anchorPrice.split(':').at(-1).trim()) : undefined
                    profitLoss = profitLoss !== undefined ? Number(profitLoss.split(':').at(-1).trim()) : undefined
                    downwardVolatility = downwardVolatility !== undefined ? downwardVolatility.split(':').at(-1).trim() === 'true' : false
                    isProfitChunk = isProfitChunk !== undefined ? isProfitChunk.split(':').at(-1).trim() === 'true' : false
    
                    return {anchorPrice, downwardVolatility, date, position, price, code, profitLoss, isProfitChunk}
                }
                
                const exit = retrieveData(messageExit)
                const entry = messageEntry !== undefined ? retrieveData(messageEntry) : idaStockVision.priceStore.currentPosition[exit.code]
                const anchorIn = 'anchorPrice' in entry ? entry.anchorPrice : undefined
                const volatilityIn = 'downwardVolatility' in entry ? entry.downwardVolatility : undefined
                const localStorageKey = `${Vision.PriceAnalysis.PROJECT_NAME}_${exit.code}`
                const report = {
                    dateIn: entry.date,
                    dateOut: exit.date,
                    code: exit.code,
                    anchorIn,
                    anchorOut: exit.anchorPrice,
                    volatilityIn,
                    volatilityOut: exit.downwardVolatility,
                    priceIn: entry.price,
                    priceOut: exit.price,
                    profitLoss: exit.profitLoss,
                    anchorProfitLoss: Vision.percentageDelta(anchorIn, exit.anchorPrice, true),
                    chunkOut: exit.isProfitChunk
                }
    
                idaStockVision.reports.push(report)
                
                if (!localStorage.hasOwnProperty(localStorageKey)){
                    localStorage.setItem(localStorageKey, JSON.stringify([]))
                }
                // save to localstorage
                localStorage.setItem(localStorageKey, JSON.stringify([...JSON.parse(localStorage.getItem(localStorageKey)), report]))
                
                // make sure you add the lowest point of the day as well just in case we use the tiny PoststartLow as the anchor to not trigger re-entry by the same lowest point
                idaStockVision.priceStore.marketHighLowRange.executedLows.get(report.code)
                    .add(report.anchorIn)
                    .add(idaStockVision.priceStore.marketHighLowRange.low.price)

                // remove isRunawayPrice from tiny start time
                if (Vision.PriceAnalysis.isTinyProfitPursuit(report.code)) {
                    // to make sure we maximize profit when next we get in at a lower valley anchor
                    const now = Date.now()
                    const tinyStartTime = new Date()
                    tinyStartTime.setHours(...Vision.PriceAnalysis.tinyStartTime(false), 0)
                    const dateStamp = Vision.PriceAnalysis.dateStringFormat(now, 'YMD')
                    const dateStampChanged = `${dateStamp}-${now}`
                    const isRunAwayFromOpeningPrice = idaStockVision.cache.get('isRunAwayFromOpeningPrice')?.get(dateStamp)
                    if (now > tinyStartTime.getTime() && isRunAwayFromOpeningPrice === true) {
                        idaStockVision.cache.get('isRunAwayFromOpeningPrice').set(dateStamp, false)
                        idaStockVision.cache.get('isRunAwayFromOpeningPrice').set(dateStampChanged, true)
                    }
                }

                fetch(`${idaStockVision.localServerUrl}/trader/reports/vision`, {
                    method: 'POST',
                    mode: 'cors',
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(report)
                })
                
                
            } catch (error) {
                const errorMessage = ['Vision - CANNOT ADD REPORT', error.toString()]
                console.log(...errorMessage)
                Vision.notify(errorMessage.join('-'))
            }
        }

        /**
         * 
         * @param {StockVision['reports']} reports 
         * @param {string[]} includeCodes 
         * @param {string[]} excludeCodes 
         */
        static viewReports(reports = [], includeCodes = [], excludeCodes = []) {
            let anchorProfitLossPercentage = 0
            let profitLossPercentage = 0
            const breakDown = []
            const formatedIncludeCodes = includeCodes.map(code => code.toUpperCase())
            const formatedExcludeCodes = excludeCodes.map(code => code.toUpperCase())
            reports.filter(report => (includeCodes.length === 0 || formatedIncludeCodes.includes(report.code)) && (excludeCodes.length === 0 || !formatedExcludeCodes.includes(report.code)))
            .forEach((report) => {
                profitLossPercentage += report.profitLoss
                const profitCapture = report.chunkOut === true ? 'chunk' : 'total'
                
                if (!Number.isNaN(report.anchorProfitLoss)) {
                    anchorProfitLossPercentage += report.anchorProfitLoss
                }

                breakDown.push([
                    report.anchorIn,
                    report.anchorOut,
                    Number(report.anchorProfitLoss).toFixed(2),
                    report.priceIn,
                    report.priceOut,
                    Number(report.profitLoss).toFixed(2),
                    report.code,
                    report.volatilityIn,
                    report.volatilityOut,
                    Vision.PriceAnalysis.dateStringFormat(report.dateIn, 'D/M h:m'),
                    Vision.PriceAnalysis.dateStringFormat(report.dateOut, 'D/M h:m'),
                    profitCapture
                ])
            })

            return {anchorProfitLossPercentage, profitLossPercentage, breakDown}
        }

        /**
         * 
         * @returns {{[key:string]: StockVision['reports']} | {}}
         */
        static retrieveReports() {
            const projectName = Vision.PriceAnalysis.PROJECT_NAME
            const localStorageKeys = Object.keys(localStorage)
            const codes = localStorageKeys
                .filter(item => item.includes(projectName))
                .map(item => Vision.PriceAnalysis.primaryCode(item.replace(`${projectName}_`,'')))
            const allPrimaryCodes = new Set(codes)
            const output = {}
            Array.from(allPrimaryCodes.values()).forEach((primaryCode) => {
                output[primaryCode] = Object.entries(localStorage)
                    .filter(item => item[0].includes(projectName) && item[0].includes(primaryCode))
                    .reduce((previousValue, currentValue) => {
                        previousValue.push(...JSON.parse(currentValue[1]))
                        return previousValue
                    }, [])
            })

            return output
        }

        static monitorReport(isEndOfDay = false, isCrypto = false) {
            // some inaccuracies for crypto precision and tradin interval but not important for now
            const priceAnalysisClass = Vision.PriceAnalysis
            const idaStockVision = window.idaStockVision
            const tradingDayTotalHours = isCrypto ? 24 : 6.5
            const today = new Date()
            const codes = Object.keys(idaStockVision.positionIn)
            const currentPrice = {price: 0, date: today.toISOString(), flags: []}
            const result = {}
            result.productionCheck = {pass: typeof idaStockVision.server.production === 'object' && typeof idaStockVision.server.production.cloud === 'string' && typeof idaStockVision.server.production.local === 'string'}
            if (isEndOfDay) {
                today.setTime(today.getTime() +  priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS)
                result.uploadHistoryCheck = {pass: undefined}
                result.uploadHistoryCheck.pass = Number.isFinite(idaStockVision.processTracker.uploadHistory) 
                    && idaStockVision.processTracker.uploadHistory > new Date().setHours(...priceAnalysisClass.tradingEndTime())
            }
            codes.forEach((code) => {
                const codeSettings = idaStockVision.settings[code]
                const dailyIntervalNumber = priceAnalysisClass.TRADING_INTERVAL_SECONDS[codeSettings.tradingInterval] < priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS
                    ? 1
                    : priceAnalysisClass.TRADING_INTERVAL_SECONDS[codeSettings.tradingInterval] / priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS
                const currentPosition = idaStockVision.priceStore.currentPosition[code]
                const isTinyCode = priceAnalysisClass.profitPursuitType(code) === priceAnalysisClass.PROFIT_PURSUIT.TINY
                const lastFiveBusinessDays = Vision.PriceAnalysis.confirmDateInMultipleDaysInterval(dailyIntervalNumber).businessDaysOfTheYearIntervalsInSeconds
                    .filter(time => time < new Date().setHours(0,0,0,0))
                    .slice(-5)
                    .map((mapTime) => {
                        const dataPointsMatched = idaStockVision.priceStore.peakValleyHistory
                            .filter((item) => priceAnalysisClass.dateStringFormat(Date.parse(item.date), 'D/M/Y') === priceAnalysisClass.dateStringFormat(mapTime, 'D/M/Y') && item.flags.includes(codeSettings.tradingInterval))
                        return dataPointsMatched.length > 0
                    })
                // every beginning of the new year will not be able to detect previous year days in general and naturally fail.
                // we check the length of the result of lastFiveBusinessDays because of how empty array is evaluated => [].every(logic) will always be true.
                const lastFiveBusinessDaysCheck = lastFiveBusinessDays.length > 0 && lastFiveBusinessDays.every(outcome => outcome === true)
                const historyDistance = Date.now() - Date.parse(idaStockVision.priceStore.peakValleyHistory[0].date)
                const analysisInstance = new priceAnalysisClass(idaStockVision.priceStore.peakValleyHistory, currentPrice, currentPosition, isCrypto, codeSettings.entryPercentageThreshold, codeSettings.exitPercentageThreshold,codeSettings.tradingInterval,codeSettings.precisionInterval,code)
                let peakValleySnapshotCheck = true
                let squashedPeakValleyCheck = true
                let tinyCodeIsPositonOutCheck = true
                const currentDayIsConfirmedForTradingInterval = priceAnalysisClass.confirmDateInMultipleDaysInterval(
                    priceAnalysisClass.TRADING_INTERVAL_DAYS[codeSettings.tradingInterval],
                    today
                ).confirmed
                const tradingIntervalSeconds = priceAnalysisClass.TRADING_INTERVAL_SECONDS[codeSettings.tradingInterval]
                const intervalAmountWithinTheDay = Math.floor((priceAnalysisClass.ONE_HOUR_IN_MILLISECONDS * tradingDayTotalHours / tradingIntervalSeconds) + 1)
                const precisionIntervalSeconds = priceAnalysisClass.TRADING_INTERVAL_SECONDS[codeSettings.precisionInterval]
                const expectedTradingIntervalSize = tradingIntervalSeconds < priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS
                    ? intervalAmountWithinTheDay
                    : 1 * 2
                const expectedPrecisionIntervalSize = precisionIntervalSeconds < priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS
                    ? Math.floor((priceAnalysisClass.ONE_HOUR_IN_MILLISECONDS * tradingDayTotalHours / precisionIntervalSeconds) - 1)
                    : 1
                const tradingIntervalCheck = !currentDayIsConfirmedForTradingInterval 
                    ? idaStockVision.priceStore.priceTimeIntervalsToday[code].size === 0
                    : idaStockVision.priceStore.priceTimeIntervalsToday[code].size === expectedTradingIntervalSize
                const precisionIntervalCheck = idaStockVision.priceStore.precisionTimeIntervalsToday[code].size === expectedPrecisionIntervalSize
                const downwardVolatilityCheck = analysisInstance.downwardVolatility() !== undefined
                const peakValleyOrderCheck = analysisInstance.peakValleyProgressionOrder.length > 0

                if (isEndOfDay) {
                    peakValleySnapshotCheck = priceAnalysisClass.confirmDateInMultipleDaysInterval(priceAnalysisClass.TRADING_INTERVAL_DAYS[codeSettings.tradingInterval]).confirmed
                        ? tradingIntervalSeconds < priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS
                            ? idaStockVision.priceStore.todaysPeakValleySnapshot[code].length === (intervalAmountWithinTheDay * 2)
                            : idaStockVision.priceStore.todaysPeakValleySnapshot[code].length === (intervalAmountWithinTheDay * 4)
                        : idaStockVision.priceStore.todaysPeakValleySnapshot[code].length === 0
                    tinyCodeIsPositonOutCheck = isTinyCode ? idaStockVision.positionIn[code] === false : tinyCodeIsPositonOutCheck
                    squashedPeakValleyCheck = historyDistance >= priceAnalysisClass.TWENTYFOUR_HOURS_IN_MILLISECONDS * 9
                }

                result[code] = {tradingIntervalCheck,precisionIntervalCheck,downwardVolatilityCheck,peakValleyOrderCheck,peakValleySnapshotCheck,tinyCodeIsPoisitonOutCheck: tinyCodeIsPositonOutCheck,squashedPeakValleyCheck,lastFiveBusinessDaysCheck}
                result[code].pass = Object.values(result[code]).every(item => item === true)
            })

            console.log(result)

            return Object.values(result).every(item => item.pass === true)
        }

        /**
         * 
         * @param {keyof StockVision["processTracker"]} process 
         * @param {string} [code] 
         */
        static trackProcess(process, code) {
            try {
                const now = Date.now()
                const idaStockVisionProcessTracker = window.idaStockVision.processTracker
                if (code === undefined && typeof idaStockVisionProcessTracker[process] !== 'object') {
                    // @ts-ignore
                    idaStockVisionProcessTracker[process] = now
                    return
                }
                idaStockVisionProcessTracker[process][code] = now
            } catch (error) {
                
            }
        }

        static deriveAnalysis(code) {
            const formattedCode = Vision.PriceAnalysis.codeFormat(code)
            const priceStore = window.idaStockVision.priceStore
            const codeSettings = window.idaStockVision.settings[formattedCode]
            const now = new Date()
            /** @type {CurrentPrice} */
            const currentPrice = {...priceStore.marketHighLowRange.currentPrice, flags: [] }
            
            return new ProjectStockVision.vision.PriceAnalysis(priceStore.peakValleyHistory, currentPrice, priceStore.currentPosition[formattedCode], codeSettings.isCrypto, codeSettings.entryPercentageThreshold, codeSettings.exitPercentageThreshold,codeSettings.tradingInterval,codeSettings.precisionInterval,formattedCode)
        }

        static connectServerSentEvents(code, retry = false) {
            try {
                // TO-DO remove hard coded link and refactor urls to a class or object before use in traderSetup
                const eventSource = new EventSource(`http://localhost:9000/trader/events/vision/${code}`)
                let chosenByServer = false
                const attemptReconnection = () => {
                    setTimeout(() => {
                        console.log('trying to connect to SSE again')
                        ProjectStockVision.vision.connectServerSentEvents(code, true)
                    }, 1000*60*0.5)
                }
                eventSource.addEventListener("message", (event) => {console.log(event.data)})
                // TO-DO create retry logic when server is disconnected permanently
                eventSource.addEventListener("error", (event) => {
                    console.log('SSE error', event)
                    eventSource.close()
                    if (retry || chosenByServer === true) {
                        attemptReconnection()
                    }
                })
                eventSource.addEventListener("open", (event) => {
                    chosenByServer = true
                })
                eventSource.addEventListener("update", (event) => {
                    ProjectStockVision.visionStatusUpdateBroadcast(event.data)
                })
                eventSource.addEventListener("quote", (event) => {
                    const quoteChannel = new BroadcastChannel('quote')
                    quoteChannel.postMessage(event.data)
                    quoteChannel.close()
                })
                
            } catch (error) {
                
            }
        }

        /**
         * 
         * @param {string[]} dataArray 
         * @param {string} fromDateString 
         * @param {string} toDateString 
         * @param {number} option 
         * @param {number} highPercentage only values between 0 & 1
         * @param {number} anomalyProfit
         * @param {number} maxProfit 
         */
        static webullSimulation = (dataArray, fromDateString, toDateString, option = 0, highPercentage = 1, anomalyProfit = 0.5, maxProfit) => {
            // simulate outcome of end of previous day to next day open and high price
            const options = {
                PREVIOUS_DAY_CLOSE_TO_OPEN: 0,
                PREVIOUS_DAY_CLOSE_TO_HIGH: 1,
                PREVIOUS_DAY_CLOSE_TO_HALF_HIGH: 2,
                PREVIOUS_DAY_CLOSE_TO_CLOSE: 3,
                PREVIOUS_DAY_OPEN_TO_OPEN: 4,
            }
            const anomalyThreshold = -4
            const anomalyProfitWindowPercentage = anomalyProfit
            let sum = 0
            let positive = 0
            let negative = 0
            let min = 0
            let max = 0
            let profitableAnomalys = 0
            /** @type {number[]} */
            const profitWindows = []
            const betweenDaysProfitWindows = []
            const anomalys = []
            // just the date with no time also defaults to midnight that day
            let fromDate = fromDateString !== undefined ? new Date(`${fromDateString},00:00`).getTime() : -Infinity
            let toDate = toDateString !== undefined ? new Date(`${toDateString},00:00`).getTime() : Infinity
            let fromDateClose, toDateClose
            const result = dataArray.map((item, index) => {
                // debugger
                let diff = 0
                const [epochSeconds, openPrice, closePrice, highPrice, lowPrice, prevDayClosePrice, volume] = item.split(',').map(i => Number(i))
                const epochMiliseconds = epochSeconds * 1000
                if (epochMiliseconds === fromDate || (!(Number.isFinite(fromDate)) && index === dataArray.length - 1)) {
                    fromDateClose = closePrice
                }
                if (epochMiliseconds === toDate || (!(Number.isFinite(toDate)) && index === 0)) {
                    toDateClose = closePrice
                }
                if (epochMiliseconds < fromDate 
                    || epochMiliseconds > toDate 
                    || option === options.PREVIOUS_DAY_OPEN_TO_OPEN && index === (dataArray.length - 1)
                ) {
                    return 0
                }

                const lowHighDiff = (highPrice - lowPrice) * highPercentage
                const lowestDropFromPreviousClose = Math.min(
                    Vision.percentageDelta(prevDayClosePrice, openPrice, true),
                    Vision.percentageDelta(prevDayClosePrice, lowPrice, true),
                )

                switch(option) {
                    case options.PREVIOUS_DAY_CLOSE_TO_OPEN:
                        // previous day close price -> open price
                        diff = Vision.percentageDelta(prevDayClosePrice, openPrice, true)
                        break
                    case options.PREVIOUS_DAY_CLOSE_TO_HIGH:
                        // previous day close price -> high price
                        diff = Vision.percentageDelta(prevDayClosePrice, highPrice, true)
                        diff = (maxProfit !== undefined && diff >= maxProfit) ? maxProfit : diff
                        break
                    case options.PREVIOUS_DAY_CLOSE_TO_HALF_HIGH:
                        // previous day close price -> half high price
                        diff = Vision.percentageDelta(prevDayClosePrice, lowPrice + lowHighDiff, true)
                        diff = (maxProfit !== undefined && diff >= maxProfit) ? maxProfit : diff
                        break
                    case options.PREVIOUS_DAY_CLOSE_TO_CLOSE:
                        // previous day close price -> close price
                        const prevCloseToHigh = Vision.percentageDelta(prevDayClosePrice, highPrice, true)
                        diff = (maxProfit !== undefined && prevCloseToHigh >= maxProfit) 
                            ? maxProfit 
                            : Vision.percentageDelta(prevDayClosePrice, closePrice, true)
                        break
                    case options.PREVIOUS_DAY_OPEN_TO_OPEN:
                        // previous day open price -> open price
                        const [yesterdayEpochSeconds, yesterdayOpenPrice, yesterdayClosePrice, yesterdayHighPrice, yesterdayLowPrice, yesterdayPrevDayClosePrice, yesterdayVolume] = dataArray[index + 1].split(',').map(i => Number(i))
                        diff = Vision.percentageDelta(yesterdayOpenPrice, openPrice, true)
                        break
                    default:

                }
                sum += diff
                diff >= 0 ? positive++ : negative++
                max = Math.max(diff, max)
                min = Math.min(diff, min)
                profitWindows.push(Vision.percentageDelta(lowPrice, highPrice))
                betweenDaysProfitWindows.push(diff)
                if (lowestDropFromPreviousClose <= anomalyThreshold) {
                    anomalys.push(lowestDropFromPreviousClose)
                    const sliceStart = index >= 6 ? index - 6 : 0
                    const sliceEnd = index
                    const sixDaysAfterToday = dataArray.slice(sliceStart, sliceEnd)
                    const openHighLowClose = sixDaysAfterToday.map(day => day.split(',').slice(1, 5))
                    const maxOfAllDays = Math.max(...openHighLowClose.flat().map(numString => Number(numString)))
                    const targetExitPrice = Vision.PriceAnalysis.percentageFinalAmount(lowPrice, anomalyProfitWindowPercentage * Math.abs(lowestDropFromPreviousClose))
                    
                    if (maxOfAllDays >= targetExitPrice) {
                        profitableAnomalys++
                    }
                }

                return diff 
                
            })

            const holdReturn =  Vision.percentageDelta(Number(fromDateClose), Number(toDateClose), true)
            const profitWindow = {
                mean: Vision.decimalPrecision(Vision.PriceAnalysis.mean(profitWindows)),
                min: Math.min(...profitWindows),
                max: Math.max(...profitWindows),
            }
            const betweenDaysProfitWindow = {
                mean: Vision.decimalPrecision(Vision.PriceAnalysis.mean(betweenDaysProfitWindows)),
                min: Math.min(...betweenDaysProfitWindows),
                max: Math.max(...betweenDaysProfitWindows),
                median: Vision.PriceAnalysis.median(betweenDaysProfitWindows),
            }
            betweenDaysProfitWindow.mode =  Vision.PriceAnalysis.mode(betweenDaysProfitWindows, undefined, betweenDaysProfitWindow.max)
            
            const anomaly = {anomalys, success: `${profitableAnomalys}/${anomalys.length}`}
            /* Notes
                - low, high, open & current price cannot be relied on to absolutely know the shape of the price behaviour
                - low & high event trigger alone will not be sufficient to get out since by the time we get in it might never trigger again
                - current low hanging fruit for getting out is monitor current price distance between high & low and when minimum
                  threshold is met of 60%+ from low then get out. if not met then stay till close of the day 15:40
                - explore rounding up currentPriceDistanceFromLowInPercentage when we can clearly see a downward trend for the day (eg 0.55,0.57)
                - [proved]explore getting out when the currentPriceDistanceFromLowInPercentage is (0 || < 0.1) and the position is still profitable
                  to minimize losses. although this could limit our profit, it makes sure we do not end up in a loss for the position 
            */

            return {sum, result, positive, negative, min, max, holdReturn, profitWindow, anomaly, betweenDaysProfitWindow}
        }

        /**
         * 
         * @param {number} low 
         * @param {number} high 
         * @param {number} currentPrice 
         * @returns {number}
         */
        static intraCurrentPriceDistanceFromLow = (low, high, currentPrice) => {
            if (currentPrice > high || currentPrice < low) {
                return
            }
            const lowHighDiff = Math.abs(high - low)
            const lowCurrentPriceDiff = Math.abs(currentPrice - low)
            const currentPriceDistanceFromLowInPercentage = lowCurrentPriceDiff/lowHighDiff
            return currentPriceDistanceFromLowInPercentage

        }

        /**
         * 
         * @param {number} currentPrice 
         * @param {number} previousClosePrice 
         * @param {number} openPrice 
         * @param {number} high
         * @param {number} threshold 0.6 for reasonable exit profit & give room for more profit. use 0 to deactivate
         * @param {boolean} currentPositionProfitable
         * @param {number} mutationEpochDate
         * @returns {boolean} 
         */
        static intraBleedingProfit = (currentPrice, previousClosePrice, openPrice, high, threshold = 0.6, currentPositionProfitable, mutationEpochDate) => {
            const startBleedingProfit = new Date().setHours(9,45,0,0)
            const stopBleedingProfit = new Date().setHours(...Vision.PriceAnalysis.tinyExitTime(false)[1],0)
            if (threshold === 0 || !currentPositionProfitable || previousClosePrice === undefined || mutationEpochDate < startBleedingProfit || mutationEpochDate >= stopBleedingProfit) {
                return false
            }
            
            const openAndHighPrice = [openPrice, high].map(item => item !== undefined ? item : 0)
            const max = Math.max(...openAndHighPrice)
            const distance = Vision.intraCurrentPriceDistanceFromLow(previousClosePrice, max, currentPrice)
            return distance < threshold
        }

        /**
         * 
         * @param {MutationRecord[]} mutationArray 
         * @param {MutationObserver} observerInstance 
         * @param {boolean} inspectorTrigger
         * @param {boolean} intraTrigger
         * The current price will first be processed, the peakValleyDetected will follow and depending on the 
         * flow of the prices it might be in sync with the current price or be detected after the current price
         * has been executed.
         */
        mutationObserverCallback = (mutationArray, observerInstance, inspectorTrigger = false, intraTrigger = false) => {
            try {
                // TO-DO have a disconnect method to cleanup setTimeouts for history upload
                const now = new Date()
                const nowEpochDate = now.getTime()
                const nowDateFullString = now.toString()
                const nowDateISOString = now.toISOString()
                const lastRecord = mutationArray.at(-1)
                const targetValue =  Vision.decimalConvert(Vision.sanitizePrice(lastRecord.target.nodeValue || lastRecord.target.textContent))
                const windowStockVision = window.idaStockVision
                const priceStore = window.idaStockVision.priceStore
                const currentPosition = priceStore.currentPosition[this.#code]
                const settings = windowStockVision.settings[this.#code]
                const isIntraOrTiny = Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(this.#code)
                /** @type {CurrentPrice} */
                const currentPrice =  {epochDate: nowEpochDate, date: nowDateISOString, price: targetValue, flags: []}
                this.#mutationCurrentPrice = currentPrice
                const positionPriceToCurrentPriceDelta = Vision.percentageDelta(currentPosition.price, currentPrice.price, true)
                this.addIntervalFlagToPeakValleyDetectedOrCurrentPrice(this.#code, currentPrice, this.#tradingInterval)
                if (inspectorTrigger === true) {
                    currentPrice.flags.push(this.#tradingInterval, Vision.PriceAnalysis.TRADING_FLAGS.REGULAR)
                }
                if (inspectorTrigger === false
                    && Vision.PriceAnalysis.isTinyOrIntraProfitPursuit(this.#code) 
                    && currentPosition.position === Vision.PriceAnalysis.IN
                    && currentPrice.price > currentPosition.price
                    && (positionPriceToCurrentPriceDelta >= settings.profitThreshold || positionPriceToCurrentPriceDelta >= settings.profitChunkThreshold)
                ) {
                    currentPrice.flags.push(this.#tradingInterval, Vision.PriceAnalysis.TRADING_FLAGS.PRECISION)
                }
                let confirmationLink = new URL(`${window.idaStockVision.notificationServerUrl}/trader/confirm`)
                const confirmationQueryParams = new URLSearchParams()
                let entryPrice = windowStockVision.settings[this.#code].manualEntryPriceThreshold
                let exitPrice = windowStockVision.settings[this.#code].manualExitPriceThreshold
                const entryPercentageThreshold = windowStockVision.settings[this.#code].entryPercentageThreshold
                const exitPercentageThreshold = windowStockVision.settings[this.#code].exitPercentageThreshold
                let entryPrecisionThreshold = windowStockVision.settings[this.#code].entryPrecisionThreshold
                let analysis, anchor
                /** @type {number | string} */
                let anchorPrice = ''
                let notificationBody = ''
                let onlyPrecisionFlagExistsOnCurrentPrice = false
                /** @type {undefined | boolean} */
                let downwardVolatilityTrail = undefined
                let exitByTradingEndTime = false
                let shouldBeExitingByTradingEndTime = false
                let enterAfterTradingEndTime = false
                let isProfitChunkExit = false
                const otherNotificationQueryParams = {}
                const autoEntryExitMode = entryPrice === undefined && exitPrice === undefined
                if (autoEntryExitMode) {
                    const peakValleyDetected = Vision.PriceAnalysis.peakValleyDetection(currentPrice, priceStore.lastPrice, priceStore.previousLastPrice)
                    this.updatePrices(currentPrice, peakValleyDetected, this.#tradingInterval, isIntraOrTiny)
                    this.runTradingIntervalInspector(this.#code, priceStore.priceTimeIntervalsToday[this.#code], Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#tradingInterval], priceStore.precisionTimeIntervalsToday[this.#code], Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#precisionInterval])
                    this.runTinyExitSetup()
                    if (Vision.PriceAnalysis.TRADING_INTERVAL_SECONDS[this.#tradingInterval] !== undefined 
                        && 'flags' in currentPrice 
                        && !currentPrice.flags.includes(this.#tradingInterval)
                    ) {
                        return
                    }
                    analysis = new WeakRef(new Vision.PriceAnalysis(priceStore.peakValleyHistory, currentPrice, currentPosition, this.#isCrypto, entryPercentageThreshold, exitPercentageThreshold, this.#tradingInterval, this.#precisionInterval, this.#code))
                    analysis = analysis.deref()
                    if (analysis === undefined) {
                        throw new Error('cannot get analysis object')
                    }
                    // priceStore.analysis[this.#code] = analysis
                    anchor = analysis.findAnchor()
                    downwardVolatilityTrail = analysis.downwardVolatility()
                    enterAfterTradingEndTime = analysis.enterAfterTradingEndTime(nowEpochDate)
                    if (analysis.currentPositionOut) {
                        shouldBeExitingByTradingEndTime = analysis.exitByTradingEndTime(nowEpochDate, true)
                        const entryMultiplier = downwardVolatilityTrail === true ? window.idaStockVision.settings[this.#code].entryMultiplier : undefined
                        const maxTinyEntryPercentage = windowStockVision.settings[this.#code].maxTinyEntryPercentageThreshold
                        const tinyHasPrecedingPeakFromAnchorValley = analysis.tinyHasPrecedingPeakFromAnchorValley(anchor)
                        entryPrecisionThreshold = analysis.isRunAwayFromOpeningPrice ? maxTinyEntryPercentage - entryPercentageThreshold : entryPrecisionThreshold
                        if (Vision.PriceAnalysis.isIntraProfitPursuit(this.#code) && !shouldBeExitingByTradingEndTime && (intraTrigger || enterAfterTradingEndTime)) {
                            entryPrice = currentPrice.price
                        } else {
                            entryPrice = !shouldBeExitingByTradingEndTime && !tinyHasPrecedingPeakFromAnchorValley
                                ? Vision.applyEntryExitThresholdToAnchor(anchor, entryPercentageThreshold, exitPercentageThreshold, entryMultiplier)
                                : undefined
                        }
                        // debugger
                    }
                    if (analysis.currentPositionIn) {
                        exitByTradingEndTime = analysis.exitByTradingEndTime(nowEpochDate)
                        const targetedProfitAcquired = analysis.targetedProfitAcquired(this.#code)
                        const targetedChunkProfitAcquired = analysis.targetedChunkProfitAcquired(this.#code, now.getHours())
                        const targetedLossAcquired = analysis.targetedLossAcquired(this.#code)
                        const isIntraProfitPursuitAndEventTriggered = Vision.PriceAnalysis.isIntraProfitPursuit(this.#code) && intraTrigger
                        const intraProfitThresholdMet = analysis.intraTargetedThresholdMet(nowEpochDate)
                        const isIntraBleedingProfit = false
                        // const isIntraBleedingProfit = Vision.PriceAnalysis.isIntraProfitPursuit(this.#code) 
                        //     && Vision.intraBleedingProfit(currentPrice.price, priceStore.yesterdayClosePrice?.price, priceStore.openPrice?.price, priceStore.marketHighLowRange.high?.price, settings.intraBleedingProfitThreshold, positionPriceToCurrentPriceDelta > 0, nowEpochDate)
                        isProfitChunkExit = targetedChunkProfitAcquired && !targetedProfitAcquired
                        exitPrice = analysis.isCurrentPositionStuck || targetedProfitAcquired || targetedChunkProfitAcquired || targetedLossAcquired || exitByTradingEndTime || isIntraProfitPursuitAndEventTriggered || intraProfitThresholdMet || isIntraBleedingProfit
                            ? currentPrice.price 
                            : Vision.applyEntryExitThresholdToAnchor(anchor, entryPercentageThreshold, exitPercentageThreshold)
                        // debugger
                    }
                    // priceStore.highestPeakAndLowestValleyToday[this.#code] = [...analysis.highestPeakAndLowestValleyToday]
                    priceStore.todaysPeakValleySnapshot[this.#code] = [...analysis.peakValleyToday]
                    anchorPrice = anchor !== undefined ? anchor.price : 'no-anchor'
                    // should be set after all flags have been possibly set
                    onlyPrecisionFlagExistsOnCurrentPrice = currentPrice.flags.includes(Vision.PriceAnalysis.TRADING_FLAGS.PRECISION) 
                        && !currentPrice.flags.includes(Vision.PriceAnalysis.TRADING_FLAGS.REGULAR)
                    const timeToUpload = Vision.setUploadPricesTimeout(this.#isCrypto,priceStore.uploadTodaysPriceTime,Vision.uploadTodaysPriceHistory)
                    if (typeof timeToUpload === 'number') {
                        priceStore.uploadTodaysPriceTime = timeToUpload
                    }
                    if (anchor !== undefined){
                        notificationBody = notificationBody.concat(`Anchor Price: ${anchorPrice} \r\n`)
                        notificationBody = notificationBody.concat(`Anchor Type: ${anchor.type} \r\n`)
                    }
                    notificationBody = window.idaStockVision.positionIn[this.#code] 
                        ? notificationBody.concat(`Gross Profit(%): ${isProfitChunkExit ? analysis.profitChunkPriceToCurrentPriceDelta : positionPriceToCurrentPriceDelta} \r\n`)
                        : notificationBody
                    notificationBody = analysis.isCurrentPositionStuck
                        ? notificationBody.concat(`Stuck: true \r\n`)
                        : notificationBody
                    notificationBody =  notificationBody.concat(`Downward volatility: ${downwardVolatilityTrail} \r\n`)
                    otherNotificationQueryParams.downwardVolatility = downwardVolatilityTrail === true
                    otherNotificationQueryParams.immediateExecution = exitByTradingEndTime === true
                    if (isProfitChunkExit && exitByTradingEndTime === false) {
                        const chunkConfirmationLink = new URL(`${window.idaStockVision.notificationServerUrl}/trader/confirm/profitChunk`)
                        notificationBody =  notificationBody.concat(`Profit chunk: true \r\n`)
                        otherNotificationQueryParams.profitChunk = {
                            isValid: isProfitChunkExit,
                            minDelta: analysis.profitChunkPriceToCurrentPriceDelta,
                            links: {
                                confirm: confirmationLink,
                                chunkConfirm: chunkConfirmationLink
                            }
                        }
                        confirmationLink = chunkConfirmationLink
                    }
                }
                const stockRangeDecision = {
                    // No need for <= to logic since probability of exact match is very low
                    enter: currentPrice.price < entryPrice,
                    exit: currentPrice.price >= exitPrice,
                }
                const stockSurfDecision = {
                    enter: onlyPrecisionFlagExistsOnCurrentPrice
                        ? Vision.numberIsWithinOneDirectionalRange(entryPrice,currentPrice.price,entryPrecisionThreshold) 
                        : currentPrice.price >= entryPrice,
                    exit: onlyPrecisionFlagExistsOnCurrentPrice 
                        ? Vision.numberIsWithinOneDirectionalRange(exitPrice,currentPrice.price,Vision.PriceAnalysis.entryExitPricePrecisionThreshold,false) 
                        : currentPrice.price <= exitPrice,
                }
                const enterDecision = !autoEntryExitMode ? stockRangeDecision.enter : stockSurfDecision.enter
                const exitDecision = !autoEntryExitMode ? stockRangeDecision.exit : stockSurfDecision.exit
                
                let color = 'red'
                let message = `[${this.#code}] DO NOTHING AT ${currentPrice.price}[${anchorPrice}] - ${nowDateFullString}`
                confirmationQueryParams.append('code', this.#code)
                confirmationQueryParams.append('price', String(currentPrice.price))
                confirmationQueryParams.append('date', nowDateISOString) // will help with scenario where entry is the max peak so the peak is not ignored for exit threshold


                if (entryPrice !== undefined && enterDecision) {
                    // No need for equals to logic since probabiloty of exact match is very low
                    message = `[${this.#code}] SWAP IN AT ${currentPrice.price}[${anchorPrice}] - ${nowDateFullString}`
                    color = 'green'
                    confirmationQueryParams.append('position', Vision.PriceAnalysis.ACTION.IN)
                    confirmationLink.search = confirmationQueryParams.toString()
                    notificationBody = notificationBody.concat(`Action Link: ${confirmationLink.toString()} \r\n`)
                    Vision.sendNotification(
                        this.#code, 
                        notificationBody, 
                        currentPrice.price, 
                        Vision.PriceAnalysis.ACTION.IN, 
                        anchorPrice, 
                        confirmationLink.toString(),
                        otherNotificationQueryParams
                    )
                    if (window.idaStockVision.positionIn[this.#code]) {
                        message = `[${this.#code}] YOU ARE IN ALREADY ${currentPrice.price}[${anchorPrice}] - ${nowDateFullString}`
                        color = 'blue'
                    }
                }
                if (exitPrice !== undefined && exitDecision) {
                    message = `[${this.#code}] SWAP OUT AT ${currentPrice.price}[${anchorPrice}] - ${nowDateFullString}`
                    color = 'orange'
                    confirmationQueryParams.append('position', Vision.PriceAnalysis.ACTION.OUT)
                    confirmationLink.search = confirmationQueryParams.toString()
                    notificationBody = notificationBody.concat(`Action Link: ${confirmationLink.toString()} \r\n`)
                    if (isProfitChunkExit && otherNotificationQueryParams.profitChunk !== undefined) {
                        otherNotificationQueryParams.profitChunk.links.confirm.search = confirmationLink.search
                        otherNotificationQueryParams.profitChunk.links.chunkConfirm.search = confirmationLink.search
                    }
                    Vision.sendNotification(
                        this.#code,
                        notificationBody,
                        currentPrice.price,
                        Vision.PriceAnalysis.ACTION.OUT,
                        anchorPrice,
                        confirmationLink.toString(),
                        otherNotificationQueryParams
                    )
                    if (!window.idaStockVision.positionIn[this.#code]) {
                        message = `[${this.#code}] YOU ARE OUT ALREADY ${currentPrice.price}[${anchorPrice}] - ${nowDateFullString}`
                        color = 'blue'
                    }
                }
                if (Vision.devConsole) {
                    console.log(`%c ${message}`,`color:white;background-color:${color};padding:50px`)
                }
            } catch (error) {
                console.log('Ida Trader Bot - MUTATION OBSERVER CALLBACK ERROR', error)
            }
        }

    }

    /**
     * 
     * @param {string} code 
     * @param {number} [entryThreshold] 
     * @param {number} [exitThreshold] 
     * @param {number} [entryMultiplierThreshold]
     * @param {boolean} [experiment] 
     * @param {number} [profitThreshold]
     * @param {number} [lossThreshold]
     * @param {IntervalFlags | undefined} [tradingInterval] 
     * @param {IntervalFlags | undefined} [precisionInterval]
     * @param {boolean} [isCrypto]
     * @param {number | 'none'} [profitChunkThreshold]
     * @returns {string}
     */
    static visionLarge(
        code,
        entryThreshold = 3,
        exitThreshold = 2,
        entryMultiplierThreshold,
        experiment = true,
        profitThreshold,
        lossThreshold,
        tradingInterval,
        precisionInterval,
        isCrypto = false,
        profitChunkThreshold
    ) {
        const codeFormatted = code.toUpperCase()
        try {
            if (typeof ProjectStockVision !== 'function') {
                throw new Error('No projectVision class on window object')
            }

            const visionInstance = new ProjectStockVision.vision(codeFormatted, undefined, undefined, isCrypto, entryThreshold, exitThreshold, tradingInterval, precisionInterval)
            if (typeof visionInstance !== 'object') {
                throw new Error('object is not returned')
            }
            window.idaStockVision.settings[codeFormatted].experiment = experiment
            window.idaStockVision.settings[codeFormatted].profitThreshold = profitThreshold
            window.idaStockVision.settings[codeFormatted].lossThreshold = lossThreshold
            window.idaStockVision.settings[codeFormatted].entryMultiplier = entryMultiplierThreshold
            window.idaStockVision.settings[codeFormatted].profitChunkThreshold = profitChunkThreshold 
                ? profitChunkThreshold !== 'none'
                    ? profitChunkThreshold
                    : undefined
                : ProjectStockVision.vision.calculateProfitChunk(profitThreshold)

            visionInstance.watch()


            return `startup is done - ${codeFormatted}`
        } catch (error) {
            console.log(error.toString())
            return `startup failed - ${codeFormatted}`
        }
    }
    
    /**
     * 
     * @param {string} code 
     * @param {number} entry 
     * @param {number} exit 
     * @param {boolean} [experiment] 
     * @param {number} [profit] 
     * @param {number} [entryMultiplier]
     * @param {IntervalFlags | undefined} [tradingInterval] 
     * @param {IntervalFlags | undefined} [precisionInterval]
     * @returns {string}
     */
    static visionSmall(code, entry, exit, entryMultiplier, experiment = false, profit, tradingInterval = '4hour', precisionInterval = '5min') {
        return ProjectStockVision.visionLarge(`${code}_small`, entry, exit, entryMultiplier, experiment, profit, undefined, tradingInterval, precisionInterval)
    }

    /**
     * 
     * @param {string} code 
     * @param {number} [tinyObservedDailyProfitWindow]
     * @param {number} [entry]
     * @param {number} [exit] 
     * @param {boolean} [experiment] 
     * @param {number} [profit] 
     * @param {number} [loss] 
     * @param {IntervalFlags} [tradingInterval]
     * @param {IntervalFlags} [precisionInterval]
     * @param {boolean} [isCrypto]
     * @returns {string}
     */
    static visionTiny(code, tinyObservedDailyProfitWindow, entry = 0.85, exit = 0.4, experiment = true, profit = 100, loss = 0.5, tradingInterval = '1hour', precisionInterval = '3min', isCrypto) {
        const codeFormatted = String(`${code}_tiny`).toUpperCase()
        const output = ProjectStockVision.visionLarge(codeFormatted, entry, exit, undefined, experiment, profit, loss, tradingInterval, precisionInterval, isCrypto)
        const idaStockVision = window.idaStockVision
        if (!(codeFormatted in idaStockVision.settings)) {
            throw new Error(`settings not found for ${codeFormatted}. Please destroy and restart`)
        }
        
        idaStockVision.settings[codeFormatted].tinyObservedDailyProfitWindow = tinyObservedDailyProfitWindow !== undefined 
            ? tinyObservedDailyProfitWindow
            : idaStockVision.settings[codeFormatted].tinyObservedDailyProfitWindow
        
        return output
    }

    /**
     * 
     * @param {string} code 
     * @param {boolean} [experiment] 
     * @param {number} [analysisProfit] 
     * @param {number} [profit] 
     * @param {number} [loss] 
     * @param {number} [bleedingProfitThreshold] use 0 to deactivate feature
     * @param {number} [lowEntryTime]
     * @param {number} [lowExitTime]
     * @param {number} [highEntryTime]
     * @param {number} [highExitTime]
     * @param {IntervalFlags} [tradingInterval]
     * @param {IntervalFlags} [precisionInterval]
     * @param {boolean} [isCrypto]
     * @returns {string}
     */
    static visionIntra(code, experiment = false, analysisProfit = 1.45, profit = 2, loss, bleedingProfitThreshold, isCrypto, lowEntryTime = 30, lowExitTime = 5, highEntryTime = 2, highExitTime = 15, tradingInterval = '1hour', precisionInterval = '3min') {
        const codeFormatted = String(`${code}_intra`).toUpperCase()
        const output = ProjectStockVision.visionLarge(codeFormatted, Infinity, Infinity, undefined, experiment, profit, loss, tradingInterval, precisionInterval, isCrypto, 'none')
        const idaStockVision = window.idaStockVision
        if (!(codeFormatted in idaStockVision.settings)) {
            throw new Error(`settings not found for ${codeFormatted}. Please destroy and restart`)
        }
        
        idaStockVision.settings[codeFormatted].intraLowEntry = lowEntryTime
        idaStockVision.settings[codeFormatted].intraLowExit = lowExitTime
        idaStockVision.settings[codeFormatted].intraHighEntry = highEntryTime
        idaStockVision.settings[codeFormatted].intraHighExit = highExitTime
        idaStockVision.settings[codeFormatted].intraTimeoutInstance = undefined
        idaStockVision.settings[codeFormatted].intraBleedingProfitThreshold = bleedingProfitThreshold
        
        return output
    }

    static visionAnomaly(code, profitThreshold = 0.5, executionMinute = 16, triggerThreshold = 4) {
        const codeFormatted = String(`${code}_anom`).toUpperCase()
        const experiment = true
        const isCrypto = false
        if (window.idaStockVision) {
            const settings = window.idaStockVision.priceStore.marketHighLowRange.anomalySettings
            settings.profitThreshold = profitThreshold
            settings.triggerThreshold = triggerThreshold
            settings.executionMinute = executionMinute
        } else {
            // for situations where we run anomaly before other profit pursuit types
            ProjectStockVision.vision.preVision.anomaly.profitThreshold = profitThreshold
            ProjectStockVision.vision.preVision.anomaly.triggerThreshold = triggerThreshold
            ProjectStockVision.vision.preVision.anomaly.executionMinute = executionMinute
            const output = ProjectStockVision.visionManual(codeFormatted, -Infinity, Infinity, isCrypto, experiment)
            return output
        }
    }

    /**
     * 
     * @param {string} code 
     * @param {number} entryManualPrice 
     * @param {number} exitManualPrice 
     * @param {boolean} [isCrypto] 
     * @param {boolean} [experiment] 
     * @returns {string}
     */
    static visionManual(code, entryManualPrice, exitManualPrice, isCrypto, experiment = false) {
        const codeFormatted = code.toUpperCase()
        const visionInstance = new ProjectStockVision.vision(codeFormatted, entryManualPrice, exitManualPrice, isCrypto, undefined, undefined, 'none', 'none')
        if (typeof visionInstance !== 'object') {
            throw new Error('object is not returned')
        }
        window.idaStockVision.settings[codeFormatted].experiment = experiment
        
        visionInstance.watch()

        return `manual startup is done - ${codeFormatted}`
    }

    static visionTools() {
        return window.idaStockVision.tools
    }
    
    static visionSettings() {
        return window.idaStockVision.settings
    }

    static visionMonitorReportBroadcast(isEndOfDay = false) {
        const broadcastChannel = new BroadcastChannel(ProjectStockVision.vision.PriceAnalysis.EVENT_NAMES.monitorReport)
        broadcastChannel.postMessage(isEndOfDay)
        broadcastChannel.close()
    }

    static visionStatusUpdateBroadcast(code = 'all') {
        const broadcastChannel = new BroadcastChannel(ProjectStockVision.vision.PriceAnalysis.EVENT_NAMES.statusUpdate)
        broadcastChannel.postMessage(code)
        broadcastChannel.close()
    }

    static visionCurrentStateBroadcast(code = 'all') {
        if (!(this.currentStateBroadCastChannel instanceof BroadcastChannel)) {
            this.currentStateBroadCastChannel = new BroadcastChannel(ProjectStockVision.vision.PriceAnalysis.EVENT_NAMES.currentState)
            this.currentStateBroadCastChannel.addEventListener('message', (messageEvent) => {
                if (messageEvent.data === 'all' || messageEvent.data.length <= 4) {
                    return
                }
                const jsonMessage = JSON.parse(messageEvent.data)
                console.log(jsonMessage)
                const messageEntries = Object.entries(jsonMessage).at(0)
                this.currentStateFromBroadcast.set(messageEntries.at(0), messageEntries.at(1))
            })
        }
        this.currentStateBroadCastChannel.postMessage(code)
    }
}

class StockVisionTrade {
    // should work for both questrade & IBKR
    // get key variables from localstorgae
    // keep screen awake
    // ping pong with [ls] to know what to do ~ 5seconds
    // buy/sell
    // check orderId is executed
    // confirm code with confirmation link
    // on orderId failure get new price only from [ls] and try to buy/sell again
    // save all important information to localStorage cause you can be logged out at anytime
    // send a notification when being sent to the logout page

    constructor() {}

    static sectors =  {
        IT: 'it',
        AUTO: 'auto',
        HEALTH: 'health',
        ENERGY: 'energy',
        STAPLE: 'staple',
        INDUSTRIAL: 'industrial',
        FINANCE: 'finance',
        TELECOM: 'telecom',
        UTILITIES: 'utilities',
        TRANSPORTATION: 'transportation',
    }

    /**
     * @type {Readonly<{[key: string]: number;}>}
     */
    static currencies = {
        CAD: 1,
        USD: 2
    }

    static reversedCurrencies = ProjectStockVision.vision.PriceAnalysis.swapObjectKeysAndValues(this.currencies)

    /**
     * @type {Readonly<{[Property in keyof {WAVE: number; ANOMALY: number; PROFIT_BABY:number; TINY:number; HOLD: number; INTRA:number; GENERAL:number;}]: number;}>}
     */
    static accountStrategy = {
        WAVE: 1,
        ANOMALY: 2,
        PROFIT_BABY: 3,
        TINY: 4,
        HOLD: 5,
        INTRA: 6,
        GENERAL: 0,
    }

    
    /**
     * @type {Readonly<{[key: number|string]: string;}>}
    */
   static accountStrategyShortHand = {
       [this.accountStrategy.WAVE]: 'wave',
       [this.accountStrategy.ANOMALY]: 'anom',
       [this.accountStrategy.PROFIT_BABY]: 'baby',
       [this.accountStrategy.TINY]: 'tiny',
       [this.accountStrategy.HOLD]: 'hold',
       [this.accountStrategy.INTRA]: 'intra',
       [this.accountStrategy.GENERAL]: 'gen' // default name for no specific strategy
    }

    /**
     * @type {Readonly<{[Poperty in keyof {RSP: number; CASH:number; TFSA:number; MARGIN:number;}]: number;}>}
     */
    static accountType = {
        RSP: 1,
        CASH: 2,
        TFSA: 3,
        MARGIN: 4,
    }

    /**
     * @type {Readonly<{[key: number]: string;}>}
     */
    static accountTypeShorthand = {
        [this.accountType.RSP]: 'rsp',
        [this.accountType.CASH]: 'cash',
        [this.accountType.TFSA]: 'tfsa',
        [this.accountType.MARGIN]: 'margin',
    }

    static questradeTradeProcess = () => {
        // access token is needed in the request header
        // use scope to find access token in sessionStorage. access token gets updated frequently
        // request headers can be flaky so make sure you are sending exactly what they are looking for
        // you will get a new orderId when you modify an existing order and the previoud orderId becomes a rootOrderId
        

        const submit = {
            requestType: 'post',
            url: 'https://api.questrade.com/v1/order-entry/stock/submit',
            payload: {
                "action": "Sell",
                "quantity": 128,
                "securityUuid": "515c3938-2281-4122-0285-869320320824",
                "orderType": "Limit",
                "duration": "Day",
                "accountUuid": "${accountId}",
                "limitPrice": 39.31,
                "quantityMode": "Quantity"
            },
            response: {
                "orderUuid": "07b22917-1b79-4be2-09ec-82055c391ede"
            },
            fetch: (accessToken,securityId,accountId,tradeType,quantity,price) => fetch("https://api.questrade.com/v1/order-entry/stock/submit", {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "content-type": "application/json",
                    "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"Windows\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": `{\"action\":\"${tradeType}\",\"quantity\":${quantity},\"securityUuid\":\"${securityId}\",\"orderType\":\"Limit\",\"duration\":\"Day\",\"accountUuid\":\"${accountId}\",\"limitPrice\":${price},\"quantityMode\":\"Quantity\"}`,
                "method": "POST",
                "mode": "cors",
                "credentials": "include"
            })
        }

        const modify = {
            fetch: (accessToken,orderId,accountId,quantity,price) => fetch(`https://api.questrade.com/v1/order-entry/stock/${orderId}`, {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "content-type": "application/json",
                    "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"Windows\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": `{\"quantity\":${quantity},\"orderType\":\"Limit\",\"duration\":\"Day\",\"accountUuid\":\"${accountId}\",\"limitPrice\":${price},\"route\":\"AUTO\",\"subRoute\":\"AUTO\"}`,
                "method": "PUT",
                "mode": "cors",
                "credentials": "include"
            }),
            response: {
                "orderUuid": "2e3e275e-36cb-43f2-06f2-0f0626362f00"
            }
        }
        
        const balance = {
            requestType: 'get',
            url: 'https://api.questrade.com/v2/brokerage-accounts-balances/${accountId}/balances?timeOfDay=current',
            response: {
                "account": {
                    "key": "${accountId}",
                    "number": "0000000000",
                    "name": "Individual RRSP",
                    "createdOn": "2020-04-22",
                    "productType": "SD",
                    "accountDetailType": "RRSP"
                },
                "cash": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 762.62
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "marketValue": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 9215.6
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 6773.69
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 9215.6
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "totalEquity": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 10253.15
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 7536.31
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 10253.15
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "buyingPower": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 745.84
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "maxBuyingPower": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 745.84
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "totalBuyingPower": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 745.84
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "totalMaxBuyingPower": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 745.84
                        }
                    ],
                    "byCurrency": [
                        {
                            "currencyCode": "CAD",
                            "amount": 1037.55
                        },
                        {
                            "currencyCode": "USD",
                            "amount": 0
                        }
                    ]
                },
                "isLinked": false,
                "linkedAccount": null,
                "pnl": {
                    "timeWeightedReturn": null,
                    "open": {
                        "combined": [
                            {
                                "currencyCode": "CAD",
                                "amount": -235.44
                            },
                            {
                                "currencyCode": "USD",
                                "amount": -173.05
                            }
                        ],
                        "byCurrency": [
                            {
                                "currencyCode": "CAD",
                                "amount": -235.44
                            },
                            {
                                "currencyCode": "USD",
                                "amount": 0
                            }
                        ]
                    },
                    "closed": {
                        "combined": [
                            {
                                "currencyCode": "CAD",
                                "amount": 0
                            },
                            {
                                "currencyCode": "USD",
                                "amount": 0
                            }
                        ],
                        "byCurrency": [
                            {
                                "currencyCode": "CAD",
                                "amount": 0
                            },
                            {
                                "currencyCode": "USD",
                                "amount": 0
                            }
                        ]
                    },
                    "day": {
                        "combined": [
                            {
                                "currencyCode": "CAD",
                                "amount": 186.16
                            },
                            {
                                "currencyCode": "USD",
                                "amount": 136.83
                            }
                        ],
                        "byCurrency": [
                            {
                                "currencyCode": "CAD",
                                "amount": 186.16
                            },
                            {
                                "currencyCode": "USD",
                                "amount": 0
                            }
                        ]
                    },
                    "dayPercentage": 0.0185,
                    "total": {
                        "combined": [
                            {
                                "currencyCode": "CAD",
                                "amount": 351.6
                            }
                        ]
                    },
                    "totalPercentage": 0.0355
                },
                "netDeposits": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 9901.55
                        }
                    ]
                },
                "totalDeposits": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 9901.55
                        }
                    ]
                },
                "totalWithdrawals": {
                    "combined": [
                        {
                            "currencyCode": "CAD",
                            "amount": 0
                        }
                    ]
                },
                "asOfDateTime": "2025-07-23T16:35:49.115"
            },
            fetch: (accessToken,accountId) => fetch(`https://api.questrade.com/v2/brokerage-accounts-balances/${accountId}/balances?timeOfDay=current`, {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"Windows\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": null,
                "method": "GET",
                "mode": "cors",
                "credentials": "include"
            }),
        }

        const orders = {
            // response data is sensitive to fromDateISO value. use far date value for wide capture of orders for generic purposes
            fetch: (accessToken, fromDateISO, statusGroup = 'All', fromAccountId, specificOrderId = '') => fetch(`https://api.questrade.com/v1/orders${(specificOrderId !== '' ? `/${specificOrderId}` : `?from-date=${fromDateISO}&status-group=${statusGroup}&limit=100&sort-by=-createdDateTime${fromAccountId ? `&account-uuid=${fromAccountId}` : ''}`)}`, {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"Windows\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": null,
                "method": "GET",
                "mode": "cors",
                "credentials": "include"
            }),
            response: {
                "data": [
                    {
                        "security": {
                            "securityUuid": "515c3938-2281-4122-0285-869320320824",
                            "symbol": "NVDA.TO",
                            "isQuotable": true,
                            "description": "NVIDIA CORP",
                            "currency": "CAD",
                            "type": "Stock",
                            "displayName": "NVDA.TO",
                            "option": null
                        },
                        "account": {
                            "accountUuid": "${accountId}",
                            "number": "00000000",
                            "name": "Individual RRSP",
                            "detailType": "RRSP"
                        },
                        "orderStatement": "Buy 100 NVDA.TO @ $40.25 Limit Day",
                        "cancelledQuantity": 0,
                        "openQuantity": 0,
                        "isDefaultRouted": true,
                        "isConditional": false,
                        "isModifiable": false,
                        "isCancellable": false,
                        "isDollarValueBased": false,
                        "hasSpecialInstructions": false,
                        "action": "Buy",
                        "goodTillDate": null,
                        "orderUuid": "35290e21-2837-4272-0e75-2133492e8707",
                        "createdDateTime": "2025-08-01T14:41:56.240Z",
                        "status": "Executed",
                        "clientSideAction": "Buy",
                        "totalQuantity": 100,
                        "dollarValue": null,
                        "limitPrice": 40.25,
                        "stopPrice": 0,
                        "duration": "Day",
                        "type": "Limit",
                        "bracket": null,
                        "bracketGroupUuid": null,
                        "crossZeroGroupUuid": null,
                        "venue": null,
                        "exchangeOrderId": "BT0250801000000281",
                        "parentOrderUuid": "35290e21-2837-4272-0e75-2133492e8707",
                        "strategyType": null,
                        "specialInstructions": {
                            "summary": null,
                            "isAnonymous": false,
                            "isAllOrNone": false,
                            "isPostOnly": false,
                            "minimumQuantity": 0,
                            "icebergQuantity": 0
                        },
                        "route": "AUTO",
                        "subRoute": "AUTO",
                        "note": null,
                        "totalFees": 0,
                        "updatedDateTime": "2025-08-01T14:42:36.426Z",
                        "filledQuantity": 100,
                        "averageFilledPrice": 40.25,
                        "stopPriceType": null,
                        "limitPriceType": "AbsoluteValue",
                        "rejectionReason": null,
                        "triggerPrice": 0,
                        "rootOrderUuid": "35290e21-2837-4272-0e75-2133492e8707",
                        "legs": null
                    },
                    {
                        "security": {
                            "securityUuid": "70362c18-013e-4022-04fd-19826d640f2c",
                            "symbol": "SMCI.TO",
                            "isQuotable": true,
                            "description": "SUPERMICRO CDR (CAD HEDGED)",
                            "currency": "CAD",
                            "type": "Stock",
                            "displayName": "SMCI.TO",
                            "option": null
                        },
                        "account": {
                            "accountUuid": "${accountId}",
                            "number": "00000000",
                            "name": "Individual RRSP",
                            "detailType": "RRSP"
                        },
                        "orderStatement": "Buy 262 SMCI.TO @ $19.10 Limit Day",
                        "cancelledQuantity": 0,
                        "openQuantity": 0,
                        "isDefaultRouted": true,
                        "isConditional": false,
                        "isModifiable": false,
                        "isCancellable": false,
                        "isDollarValueBased": false,
                        "hasSpecialInstructions": false,
                        "action": "Buy",
                        "goodTillDate": null,
                        "orderUuid": "3d550b25-4c11-45b2-08b4-0d390b388b06",
                        "createdDateTime": "2025-08-01T14:37:01.763Z",
                        "status": "Executed",
                        "clientSideAction": "Buy",
                        "totalQuantity": 262,
                        "dollarValue": null,
                        "limitPrice": 19.1,
                        "stopPrice": 0,
                        "duration": "Day",
                        "type": "Limit",
                        "bracket": null,
                        "bracketGroupUuid": null,
                        "crossZeroGroupUuid": null,
                        "venue": null,
                        "exchangeOrderId": "38LQ3ZEVEXVX",
                        "parentOrderUuid": "3d550b25-4c11-45b2-08b4-0d390b388b06",
                        "strategyType": null,
                        "specialInstructions": {
                            "summary": null,
                            "isAnonymous": false,
                            "isAllOrNone": false,
                            "isPostOnly": false,
                            "minimumQuantity": 0,
                            "icebergQuantity": 0
                        },
                        "route": "AUTO",
                        "subRoute": "AUTO",
                        "note": null,
                        "totalFees": 0,
                        "updatedDateTime": "2025-08-01T14:39:02.804Z",
                        "filledQuantity": 262,
                        "averageFilledPrice": 19.1,
                        "stopPriceType": null,
                        "limitPriceType": "AbsoluteValue",
                        "rejectionReason": null,
                        "triggerPrice": 0,
                        "rootOrderUuid": "3d550b25-4c11-45b2-08b4-0d390b388b06",
                        "legs": null
                    },
                    {
                        "security": {
                            "securityUuid": "515c3938-2281-4122-0285-869320320824",
                            "symbol": "NVDA.TO",
                            "isQuotable": true,
                            "description": "NVIDIA CORP",
                            "currency": "CAD",
                            "type": "Stock",
                            "displayName": "NVDA.TO",
                            "option": null
                        },
                        "account": {
                            "accountUuid": "${accountId}",
                            "number": "00000000",
                            "name": "Individual RRSP",
                            "detailType": "RRSP"
                        },
                        "orderStatement": "Sell 126 NVDA.TO @ $40.35 Limit Day",
                        "cancelledQuantity": 0,
                        "openQuantity": 0,
                        "isDefaultRouted": true,
                        "isConditional": false,
                        "isModifiable": false,
                        "isCancellable": false,
                        "isDollarValueBased": false,
                        "hasSpecialInstructions": false,
                        "action": "Sell",
                        "goodTillDate": null,
                        "orderUuid": "1f00298a-1059-4052-0052-10c962005500",
                        "createdDateTime": "2025-07-29T19:50:13.176Z",
                        "status": "Executed",
                        "clientSideAction": "Sell",
                        "totalQuantity": 126,
                        "dollarValue": null,
                        "limitPrice": 40.35,
                        "stopPrice": 0,
                        "duration": "Day",
                        "type": "Limit",
                        "bracket": null,
                        "bracketGroupUuid": null,
                        "crossZeroGroupUuid": null,
                        "venue": "TSX",
                        "exchangeOrderId": "ST0250729000000318",
                        "parentOrderUuid": "57320975-3ed9-4382-0382-1eac4d233800",
                        "strategyType": null,
                        "specialInstructions": {
                            "summary": null,
                            "isAnonymous": false,
                            "isAllOrNone": false,
                            "isPostOnly": false,
                            "minimumQuantity": 0,
                            "icebergQuantity": 0
                        },
                        "route": "AUTO",
                        "subRoute": "AUTO",
                        "note": null,
                        "totalFees": 0,
                        "updatedDateTime": "2025-07-29T19:54:10.147Z",
                        "filledQuantity": 126,
                        "averageFilledPrice": 40.35,
                        "stopPriceType": null,
                        "limitPriceType": "AbsoluteValue",
                        "rejectionReason": null,
                        "triggerPrice": 0,
                        "rootOrderUuid": "1b1e0790-3e4c-4122-0722-294628273200",
                        "legs": null
                    },
                    {
                        "security": {
                            "securityUuid": "515c3938-2281-4122-0285-869320320824",
                            "symbol": "NVDA.TO",
                            "isQuotable": true,
                            "description": "NVIDIA CORP",
                            "currency": "CAD",
                            "type": "Stock",
                            "displayName": "NVDA.TO",
                            "option": null
                        },
                        "account": {
                            "accountUuid": "${accountId}",
                            "number": "00000000",
                            "name": "Individual RRSP",
                            "detailType": "RRSP"
                        },
                        "orderStatement": "Sell 126 NVDA.TO @ $40.40 Limit Day",
                        "cancelledQuantity": 0,
                        "openQuantity": 126,
                        "isDefaultRouted": true,
                        "isConditional": false,
                        "isModifiable": false,
                        "isCancellable": false,
                        "isDollarValueBased": false,
                        "hasSpecialInstructions": false,
                        "action": "Sell",
                        "goodTillDate": null,
                        "orderUuid": "57320975-3ed9-4382-0382-1eac4d233800",
                        "createdDateTime": "2025-07-29T19:47:39.564Z",
                        "status": "Replaced",
                        "clientSideAction": "Sell",
                        "totalQuantity": 126,
                        "dollarValue": null,
                        "limitPrice": 40.4,
                        "stopPrice": 0,
                        "duration": "Day",
                        "type": "Limit",
                        "bracket": null,
                        "bracketGroupUuid": null,
                        "crossZeroGroupUuid": null,
                        "venue": null,
                        "exchangeOrderId": "ST0250729000000317",
                        "parentOrderUuid": "335f0896-24c3-4522-0225-411c37320207",
                        "strategyType": null,
                        "specialInstructions": {
                            "summary": null,
                            "isAnonymous": false,
                            "isAllOrNone": false,
                            "isPostOnly": false,
                            "minimumQuantity": 0,
                            "icebergQuantity": 0
                        },
                        "route": "AUTO",
                        "subRoute": "AUTO",
                        "note": null,
                        "totalFees": 0,
                        "updatedDateTime": "2025-07-29T19:50:13.271Z",
                        "filledQuantity": 0,
                        "averageFilledPrice": 0,
                        "stopPriceType": null,
                        "limitPriceType": "AbsoluteValue",
                        "rejectionReason": null,
                        "triggerPrice": 0,
                        "rootOrderUuid": "1b1e0790-3e4c-4122-0722-294628273200",
                        "legs": null
                    },
                ],
                "metadata": {
                    "previousLink": "",
                    "nextLink": "/v1/orders?from-date=2025-07-01T17:56:22.911Z&status-group=All&limit=20&sort-by=-createdDateTime&cursor=MzEyNzQ0MjE5",
                    "totalCount": 60,
                    "count": 20
                }
            }
        }
        
        const specificOrder = {
            fetch: (accessToken, orderId) => orders.fetch(accessToken, undefined, undefined, orderId),
            response: orders.response.data[0]
        }

        const position = {
            requestType: 'get',
            url: 'https://api.questrade.com/v1/positions?underlying-security-uuid=515c3938-2281-4122-0285-869320320824&account-product-type=SD',
            fetch: (accessToken, securityUuid) => fetch(`https://api.questrade.com/v1/positions?underlying-security-uuid=${securityUuid}&account-product-type=SD`, {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"Windows\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": null,
                "method": "GET",
                "mode": "cors",
                "credentials": "include"
            }),
            response: {
                "data": [
                    {
                        "securityUuid": "515c3938-2281-4122-0285-869320320824",
                        "openQuantity": 128,
                        "closedQuantity": 0,
                        "averagePrice": 39.31,
                        "marketValue": 4966.4,
                        "percentageOfPortfolio": 0.4837,
                        "openPnl": -65.28,
                        "closedPnl": 0,
                        "percentageOfPnl": -0.0129,
                        "percentageOfPnlDay": 0.0109,
                        "bookValue": 5031.68,
                        "currency": "CAD",
                        "createdDateTime": "2025-07-15T13:40:26.591Z",
                        "entryPrice": 0,
                        "pnlDay": 53.75,
                        "account": {
                            "accountUuid": "${accountId}",
                            "number": "00000000",
                            "name": "Individual RRSP",
                            "productType": "SD",
                            "detailType": "RRSP"
                        },
                        "marketData": {
                            "lastPrice": 38.8,
                            "priceChangeAmount": 0.42,
                            "priceChangePercent": 0.0109,
                            "bidPrice": 38.79,
                            "bidSize": 95,
                            "askPrice": 38.81,
                            "askSize": 18,
                            "volume": 256524
                        },
                        "security": {
                            "symbol": "NVDA.TO",
                            "description": "NVIDIA CORP",
                            "listingMarket": "TSX",
                            "listingMarketUuid": "21051101-0341-4012-0191-008105210919",
                            "assetGroup": null,
                            "type": "Stock",
                            "isQuotable": true,
                            "isTradable": true,
                            "earningsDate": null
                        }
                    }
                ],
                "metadata": {
                    "previousLink": "",
                    "nextLink": "",
                    "totalCount": 1,
                    "count": 1
                }
            },
        }

        const searchStockCode = {
            fetch: (accessToken,pattern) => fetch(`https://api.questrade.com/v1/securities?pattern=${pattern}&have-options=false&limit=8`, {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"Windows\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": null,
                "method": "GET",
                "mode": "cors",
                "credentials": "include"
            })
        }

        const getMarketData = {
            statusCode: 200,
            failureStatusCode: 400,
            // you can set multiple (symbols) query parameters to get results for multiple securities all at once & can only handle a maximum of 20
            // make sense to get one at a time by default as prices can change drastically between sequential processing
            fetch: (accessToken,securityId) => {
                const url = new URL('https://api.questrade.com/v1/market-data/update')
                if (Array.isArray(securityId)) {
                    // TO-DO slice out only 20 since the api can only handle that much in one request
                    securityId.forEach(id => url.searchParams.append('symbols', id))
                } else {
                    url.searchParams.set('symbols', securityId)
                }

                return fetch(url.toString(), {
                    "headers": {
                        "accept": "application/json, text/plain, */*",
                        "accept-language": "en-US,en;q=0.9",
                        "authorization": `Bearer ${accessToken}`,   
                        "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
                        "sec-ch-ua-mobile": "?0",
                        "sec-ch-ua-platform": "\"Windows\"",
                        "sec-fetch-dest": "empty",
                        "sec-fetch-mode": "cors",
                        "sec-fetch-site": "same-site"
                    },
                    "referrer": "https://myportal.questrade.com/",
                    "body": null,
                    "method": "GET",
                    "mode": "cors",
                    "credentials": "include"
                })
            },
            response: [
                {
                    "securityUuid": "74591a1c-134a-4412-07e5-a4970f270e14",
                    "symbol": "CEGS.TO",
                    "currency": "CAD",
                    "lastPrice": 19.44,
                    "priceChangeAmount": -1.22,
                    "priceChangePercent": -0.059051,
                    "bidPrice": 18.97,
                    "bidSize": 5,
                    "askPrice": 19.08,
                    "askSize": 5,
                    "midPrice": 19.025,
                    "dailyHighPrice": 19.44,
                    "dailyLowPrice": 18.99,
                    "volume": 3892,
                    "isRealtime": true,
                    "afterHourLastPrice": 19.44,
                    "afterHourPriceChangeAmount": null,
                    "afterHourPriceChangePercent": null,
                    "snapDateTime": "2026-03-31T13:32:51Z",
                    "exchangeStatus": "Open",
                    "lastTrade": "2026-03-31T13:31:27Z",
                    "openPrice": 19.09
                },
            ]
        }

        const getHistoricalData = {
            statusCode: 200,
            failureStatusCode: 400,
            // granularity must be one of the following values: 1s, 5s, 10s, 15s, 30s, 1m, 2m, 3m, 5m, 10m, 15m, 30m, 1h, 4h, 1d, 1wk, 1mo
            fetch: (accessToken,securityId) => fetch("https://api.questrade.com/v1/historical-data?granularity=1m&from=2026-11-09T05:00:00.000Z&to=2026-11-11T04:59:59.999Z&trading_hours_only=true&uuid=5a380a4e-1e94-4a32-0c8b-0c79af4c183a", {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": "Bearer qym8CZj-pkdm1tKdKDgjWEkKkhCGOodU4NV5sVFKR_6-iifYWHOTs-WSmtl4DWPCgBGFF_HCht7egfxpKu_djA",
                    "priority": "u=1, i",
                    "sec-ch-ua": "\"Chromium\";v=\"149\", \"Not)A;Brand\";v=\"24\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"macOS\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": null,
                "method": "GET",
                "mode": "cors",
                "credentials": "include"
            }),
            response: {
                delayed: false,
                granularity: '1m',
                historicalData: [
                    {
                        "startDateTime": "2026-11-09T14:30:00.000Z",
                        "endDateTime": "2026-11-09T14:31:00.000Z",
                        "openPrice": 344.995,
                        "closePrice": 347.04,
                        "highPrice": 347.04,
                        "lowPrice": 344.78,
                        "volume": 784012,
                        "volumeWeightedAveragePrice": 345.046821,
                        "marketSession": null
                    },
                    {
                        "startDateTime": "2026-11-09T20:59:00.000Z",
                        "endDateTime": "2026-11-09T21:00:00.000Z",
                        "openPrice": 350.71,
                        "closePrice": 350.49,
                        "highPrice": 350.8,
                        "lowPrice": 350.41,
                        "volume": 778246,
                        "volumeWeightedAveragePrice": 350.151894,
                        "marketSession": null
                    }
                ],
                historicalReturn: {
                    "from": "2026-11-09T14:30:00.000Z",
                    "to": "2026-11-09T21:00:00.000Z",
                    "returnAmount": 5.4950000000000045,
                    "returnPercent": 0.01592776706908797
                },
                listingMarket: 'NASDAQ',
                symbol: 'AAPL',
                tradingHours: true,
            }
        }

        const cancelOrder = {
            response: null,
            failureResponse: {
                "resource": "orderEntry",
                "message": "This order has already been cancelled",
                "code": "400",
                "timestamp": "2026-04-21T23:25:57.691Z"
            },
            statusCode: 204,
            failureStatusCode: 400,
            fetch: (accessToken,orderId) => fetch(`https://api.questrade.com/v1/order-entry/${orderId}`, {
                "headers": {
                    "accept": "application/json, text/plain, */*",
                    "accept-language": "en-US,en;q=0.9",
                    "authorization": `Bearer ${accessToken}`,
                    "sec-ch-ua": "\"Google Chrome\";v=\"147\", \"Not.A/Brand\";v=\"8\", \"Chromium\";v=\"147\"",
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": "\"macOS\"",
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-site"
                },
                "referrer": "https://myportal.questrade.com/",
                "body": null,
                "method": "DELETE",
                "mode": "cors",
                "credentials": "include"
            })
        }

        const scopeToFindAccessToken = "openid brokerage.accounts.all brokerage.account-onboarding.read brokerage.orders.all brokerage.balances.all brokerage.trading.all brokerage.research.all brokerage.market-research.all brokerage.watchlists.all brokerage.charts.read brokerage.securities.read brokerage.positions.read brokerage.portfolios.read brokerage.quotes.read brokerage.settings.all brokerage.investing-insights.all all.notifications.all all.usersettings.all enterprise.staggered-rollout.read brokerage.account-transactions.read enterprise.document-centre-tax-slip.read brokerage.brokerage-customer-tier.read brokerage.portfolios-questionnaire.read"

        return {submit,modify,balance,orders,cancelOrder,getMarketData,searchStockCode,scopeToFindAccessToken,specificOrder}

    }

    // static ibkrTradeProcess = () => {
    //     // No need for access token in request header
    //     const order = {
    //         requestType: 'post',
    //         url: 'https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/account/${accountID}/orders',
    //         payload: {
    //             "orders": [
    //                 {
    //                     "quantity": 3,
    //                     "orderType": "LMT",
    //                     "price": 38.55,
    //                     "tif": "DAY",
    //                     "outsideRTH": false,
    //                     "acctId": ${accountID},
    //                     "cOID": "31746922", //you generate this yourself
    //                     "conidex": "541229759",
    //                     "side": "BUY",
    //                     "allOrNone": false,
    //                     "originator": "Side-Order"
    //                 },
    //                 {
    //                     "quantity": 3,
    //                     "orderType": "LMT",
    //                     "price": 39.87,
    //                     "tif": "DAY",
    //                     "outsideRTH": false,
    //                     "acctId": "${accountID}",
    //                     "cOID": "57261337", //you generate this yourself
    //                     "conidex": "541229759",
    //                     "side": "SELL",
    //                     "allOrNone": false,
    //                     "originator": "Side-Order"
    //                 }
    //             ]
    //         },
    //         response: [
    //             {
    //                 "id": "5d3d50f0-f4ce-4bbf-9997-a49545ed9e62",
    //                 "message": [
    //                     "You are submitting an order without market data. We strongly recommend against this as it may result in erroneous and unexpected trades.\nAre you sure you want to submit this order?"
    //                 ],
    //                 "isSuppressed": false,
    //                 "messageIds": [
    //                     "o354"
    //                 ]
    //             }
    //         ],
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/account/${accountID}/orders", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "content-type": "application/json; charset=utf-8",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": "{\"orders\":[{\"quantity\":3,\"orderType\":\"LMT\",\"price\":39.87,\"tif\":\"DAY\",\"outsideRTH\":false,\"acctId\":\"${accountID}\",\"cOID\":\"57261338\",\"conidex\":\"541229759\",\"side\":\"SELL\",\"allOrNone\":false,\"originator\":\"Side-Order\"}]}",
    //             "method": "POST",
    //             "mode": "cors",
    //             "credentials": "include"
    //         }).then((data) => {return data.json()}).then((data) => {console.log(data)})
    //     }

    //     const marketDataConfirmation = {
    //         requestType: 'post',
    //         url: 'https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/reply/5d3d50f0-f4ce-4bbf-9997-a49545ed9e62',
    //         payload: {
    //             "confirmed": true
    //         },
    //         response: [
    //             {
    //                 "id": "becd9797-7852-4992-91cd-f023efd3da89",
    //                 "message": [
    //                     "<h4>Confirm Mandatory Cap Price</h4>To avoid trading at a price that is not consistent with a fair and orderly market, IB may set a cap (for a buy order) or floor (for a sell order). THIS MAY CAUSE AN ORDER THAT WOULD OTHERWISE BE MARKETABLE NOT TO BE TRADED."
    //                 ],
    //                 "isSuppressed": false,
    //                 "messageIds": [
    //                     "o10153"
    //                 ]
    //             }
    //         ],
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/reply/11d43d3c-6678-41a5-95fe-44959fa52a69", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "content-type": "application/json; charset=utf-8",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": "{\"confirmed\":true}",
    //             "method": "POST",
    //             "mode": "cors",
    //             "credentials": "include"
    //         }).then((data) => {return data.json()}).then((data) => {console.log(data)})
    //     }
        
    //     const priceCapConfirmation = {
    //         requestType: 'post',
    //         url: 'https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/reply/becd9797-7852-4992-91cd-f023efd3da89',
    //         payload: {
    //             "confirmed": true
    //         },
    //         response: [
    //             {
    //                 "order_id": "1568727945",
    //                 "local_order_id": "31746922",
    //                 "order_status": "Submitted",
    //                 "encrypt_message": "1"
    //             }
    //         ],
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/reply/3b6a26d9-6269-4bf9-b8b2-dcef97dcf332", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "content-type": "application/json; charset=utf-8",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": "{\"confirmed\":true}",
    //             "method": "POST",
    //             "mode": "cors",
    //             "credentials": "include"
    //         }).then((data) => {return data.json()}).then((data) => {console.log(data)})
    //     }

    //     const position = {
    //         requestType: 'get',
    //         url: 'https://portal.interactivebrokers.com/portal.proxy/v1/portal/portfolio2/${accountID}/positions',
    //         urlNoCache: 'https://portal.interactivebrokers.com/portal.proxy/v1/portal/portfolio/${accountID}/combo/positions?nocache=true',
    //         response: [
    //             {
    //                 "acctId": "${accountID}",
    //                 "model": "",
    //                 "position": 3,
    //                 "conid": 541229759,
    //                 "avgCost": 38.742767,
    //                 "avgPrice": 38.742767,
    //                 "currency": "CAD",
    //                 "description": "NVDA @TSE",
    //                 "isLastToLoq": null,
    //                 "marketPrice": 38.560001,
    //                 "marketValue": 115.680004,
    //                 "mktPrice": 38.560001,
    //                 "mktValue": 115.680004,
    //                 "realizedPnl": 0,
    //                 "secType": "STK",
    //                 "timestamp": null,
    //                 "unrealizedPnl": -0.548296,
    //                 "contractDesc": "NVDA @TSE",
    //                 "assetClass": "STK",
    //                 "sector": "Technology",
    //                 "group": "Semiconductors"
    //             }
    //         ],
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/portfolio2/${accountID}/positions", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": null,
    //             "method": "GET",
    //             "mode": "cors",
    //             "credentials": "include"
    //         })
    //     }
        
    //     const searchStockCode = {
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/secdef/search", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "content-type": "application/json; charset=utf-8",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": "{\"symbol\":\"NVDA\",\"pattern\":true,\"referrer\":\"\"}",
    //             "method": "POST",
    //             "mode": "cors",
    //             "credentials": "include"
    //         }).then((data) => {return data.json()}).then((data) => {console.log(data)})
    //     }

    //     const balance = {
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/account/${accountID}/summary", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": null,
    //             "method": "GET",
    //             "mode": "cors",
    //             "credentials": "include"
    //         }).then((data) => {return data.json()}).then((data) => {console.log(data)})
    //     }
        
    //     const deleteOrder = {
    //         fetch: fetch("https://portal.interactivebrokers.com/portal.proxy/v1/portal/iserver/account/${accountID}/order/1503457449", {
    //             "headers": {
    //                 "accept": "*/*",
    //                 "accept-language": "en-US,en;q=0.9",
    //                 "cache-control": "no-cache",
    //                 "pragma": "no-cache",
    //                 "priority": "u=1, i",
    //                 "sec-ch-ua": "\"Not)A;Brand\";v=\"8\", \"Chromium\";v=\"138\", \"Google Chrome\";v=\"138\"",
    //                 "sec-ch-ua-mobile": "?0",
    //                 "sec-ch-ua-platform": "\"Windows\"",
    //                 "sec-fetch-dest": "empty",
    //                 "sec-fetch-mode": "cors",
    //                 "sec-fetch-site": "same-origin"
    //             },
    //             "referrer": "https://portal.interactivebrokers.com/portal/?loginType=1&action=ACCT_MGMT_MAIN",
    //             "body": null,
    //             "method": "DELETE",
    //             "mode": "cors",
    //             "credentials": "include"
    //         }).then((data) => {return data.json()}).then((data) => {console.log(data)})
    //     }
    // }

    static constants = {
        localServer: {
            serverUrl: 'http://localhost:9000'
        },
        cloudServer: {
            serverUrl: 'https://styleminions.co/ninja'
        },
        serverApi: {
            notify: '/trader/notify'
        },
        notification: {
            subjectGeneral: '[BWA] NOTIFICATION',
        },
        localStorageName: 'stockvisionTrade',
        pingPongInterval: 1000*5,
        orderInspectionDelay: 1000*60*1,
        modifyThreshold: (60/5) * 0.25, // keep within 1 minute for now
        questrade: {
            // Make sure the element(s) are not triggering network events to not crash the browser eg menu buttons, page scroll, etc
            firstElement: () => document.querySelector('shell-root shell-header button'),
            secondElement: () => document.querySelector('shell-root shell-header button'),
            sideMenuBackdrop: () => document.querySelector('shell-root shell-sidebar .sidebar-backdrop'),
            trade: {
                buy: 'Buy',
                sell: 'Sell',
                orderId: 'orderUuid',
                orderStatus: {
                    executed: 'Executed',
                    accepted: 'Accepted',
                    pending: 'Pending',
                    partial: 'Partial',
                    queued: 'Queued',
                    activated: 'Activated',
                    rejected: 'Rejected',
                    replaced: 'Replaced',
                    expired: 'Expired',
                },
                statusGroup: {
                    open: 'Open',
                    closed: 'Closed',
                    all: 'All'
                }
            },
            tradeProcess: this.questradeTradeProcess(),
            securityIds: [
                {securityUuid: "70362c18-013e-4022-04fd-19826d640f2c", symbol: "SMCI.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "515c3938-2281-4122-0285-869320320824", symbol: "NVDA.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "15203112-167e-4502-01ec-9e4294810e0d", symbol: "TSLA.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "2a101833-8e5a-4a92-072a-00921187129b", symbol: "INTC.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "9f4c3d4e-1f26-4f72-0825-639e57381274", symbol: "CSCO.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "0f1e8ea0-0878-4f02-0b86-0b1c946b0807", symbol: "AMZN.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "0e190f77-0a1b-4e02-0a47-8f9f976a1406", symbol: "AAPL.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "7b13479e-0991-4b22-00f6-2d5761600f27", symbol: "MU.TO", sector: this.sectors.IT, currency: "CAD"},
                {securityUuid: "5e200780-1613-4e32-0997-8b946d591936", symbol: "PFE.TO", sector: this.sectors.HEALTH, currency: "CAD"},
                {securityUuid: "241f5446-0d09-4482-00ed-a79a5f500e8c", symbol: "LLY.TO", sector: this.sectors.HEALTH, currency: "CAD"},
                {securityUuid: "439a2953-0d8d-4322-0cb2-770f5d5c0b23", symbol: "F.TO", sector: this.sectors.AUTO, currency: "CAD"},
                {securityUuid: "12910d3f-164a-4202-0964-97986c590605", symbol: "GEV.TO", sector: this.sectors.INDUSTRIAL, currency: "CAD"},
                {securityUuid: "5d012344-69a4-4d72-02bb-252ca1520b7a", symbol: "VZ.TO", sector: this.sectors.TELECOM, currency: "CAD"},
                {securityUuid: "2d171b36-1c8a-4d92-0d5f-08958d5d059e", symbol: "XOM.TO", sector: this.sectors.ENERGY, currency: "CAD"},
                {securityUuid: "054d0f5c-1e0a-4512-0c24-3482a94c0215", symbol: "ENB.TO", sector: this.sectors.ENERGY, currency: "CAD"},
                {securityUuid: "2727298f-0689-4782-0cd6-3f283c5c1d87", symbol: "OXY.TO", sector: this.sectors.ENERGY, currency: "CAD"},
                {securityUuid: "28121091-1785-4832-0868-d39088581639", symbol: "CVX.TO", sector: this.sectors.ENERGY, currency: "CAD"},
                {securityUuid: "5719561c-23b9-4752-02ae-828d02026a5f", symbol: "COST.TO", sector: this.sectors.STAPLE, currency: "CAD"},
                {securityUuid: "22302c83-3b3a-4222-0ea7-8895575e0a26", symbol: "WMT.TO", sector: this.sectors.STAPLE, currency: "CAD"},
                {securityUuid: "10210935-170f-4012-09d4-32a494591d15", symbol: "PG.TO", sector: this.sectors.STAPLE, currency: "CAD"},
                {securityUuid: "2a29270e-0834-4a42-0b17-5087796b0146", symbol: "VISA.TO", sector: this.sectors.FINANCE, currency: "CAD"},
                {securityUuid: "6f571411-05be-4f32-0275-89925c220734", symbol: "MA.TO", sector: this.sectors.FINANCE, currency: "CAD"},
                {securityUuid: "231e5345-5e4f-4302-08ca-a4990d880c0b", symbol: "JNJ.TO", sector: this.sectors.HEALTH, currency: "CAD"},
                {securityUuid: "74591a1c-134a-4412-07e5-a4970f270e14", symbol: "CEGS.TO", sector: this.sectors.UTILITIES, currency: "CAD"},
                {securityUuid: "a5813b4d-2458-4582-0732-14137e670383", symbol: "UNP.TO", sector: this.sectors.TRANSPORTATION, currency: "CAD"},
                // USD
                {securityUuid: "14246129-1360-4452-09b0-2185a5591b51", symbol: "SMCI", sector: this.sectors.IT, currency: "USD"},
                {securityUuid: "1f2c511b-0b83-4f92-0dac-66503e9d0a9d", symbol: "NVDA", sector: this.sectors.IT, currency: "USD"},
                {securityUuid: "2a213c25-2d57-4a22-096c-2b617d89062d", symbol: "TSLA", sector: this.sectors.IT, currency: "USD"},
                {securityUuid: "681b2b44-1859-4882-02ff-0d667062cf8e", symbol: "INTC", sector: this.sectors.IT, currency: "USD"},
                {securityUuid: "15540005-182f-4582-02a3-91a02e521a82", symbol: "CSCO", sector: this.sectors.IT, currency: "USD"},
                {securityUuid: "011f0a2d-0a0f-4152-0f5e-188a070f455f", symbol: "AMZN", sector: this.sectors.IT, currency: "USD", extract: true},
                {securityUuid: "5a380a4e-1e94-4a32-0c8b-0c79af4c183a", symbol: "AAPL", sector: this.sectors.IT, currency: "USD", extract: true},
                {securityUuid: "2c064146-109f-4c92-0bc9-1980205b1c98", symbol: "MU", sector: this.sectors.IT, currency: "USD"},
                {securityUuid: "411b118c-003b-4132-01b8-078a07412b39", symbol: "PFE", sector: this.sectors.HEALTH, currency: "USD", extract: true},
                {securityUuid: "02261f37-070e-4282-08bf-1f627a48bb8e", symbol: "LLY", sector: this.sectors.HEALTH, currency: "USD"},
                {securityUuid: "541a8d63-1d2d-4462-04e9-7e9902140e68", symbol: "F", sector: this.sectors.AUTO, currency: "USD"},
                {securityUuid: "7b0e1026-8a46-4b92-084a-4da02468049b", symbol: "GEV", sector: this.sectors.INDUSTRIAL, currency: "USD", extract: true},
                {securityUuid: "6c2c0371-172f-4c02-0368-62969f435609", symbol: "VZ", sector: this.sectors.TELECOM, currency: "USD", extract: true},
                {securityUuid: "1702261a-0798-4762-090b-153b0149006a", symbol: "XOM", sector: this.sectors.ENERGY, currency: "USD", extract: true},
                {securityUuid: "03221f0b-305d-4342-0d67-3783ae4d0646", symbol: "ENB", sector: this.sectors.ENERGY, currency: "USD"},
                {securityUuid: "4737304c-0c30-4792-006f-1d55ae60669e", symbol: "OXY", sector: this.sectors.ENERGY, currency: "USD"},
                {securityUuid: "0d0b223f-668d-4d82-09bb-1f1374591b8a", symbol: "CVX", sector: this.sectors.ENERGY, currency: "USD", extract: true},
                {securityUuid: "0f482004-0177-4f72-03b0-1e9b99531b71", symbol: "COST", sector: this.sectors.STAPLE, currency: "USD", extract: true},
                {securityUuid: "011d3e46-5f46-4172-0aca-978e177a1c7b", symbol: "WMT", sector: this.sectors.STAPLE, currency: "USD", extract: true},
                {securityUuid: "1c370211-1e51-4c42-040c-a9652d84004d", symbol: "PG", sector: this.sectors.STAPLE, currency: "USD"},
                {securityUuid: "1e12101d-163e-4e12-0d04-678e0f5d6015", symbol: "V", sector: this.sectors.FINANCE, currency: "USD"},
                {securityUuid: "5b1f17ae-3923-4b62-0247-0a948b520466", symbol: "MA", sector: this.sectors.FINANCE, currency: "USD"},
                {securityUuid: "432a503b-16e5-4332-08fc-095046881f3d", symbol: "IBKR", sector: this.sectors.FINANCE, currency: "USD", extract: true},
                {securityUuid: "50070502-1d4a-4052-036a-06821e03065b", symbol: "NDAQ", sector: this.sectors.FINANCE, currency: "USD", extract: true},
                {securityUuid: "16280c20-0447-46a2-035f-1d33276375ae", symbol: "JNJ", sector: this.sectors.HEALTH, currency: "USD", extract: true},
                {securityUuid: "7e3a3b11-0204-4e22-0fbd-949b2a5f1b2c", symbol: "CEG", sector: this.sectors.UTILITIES, currency: "USD"},
                {securityUuid: "13270d2c-1fa3-4322-0ca4-35880c5c6a25", symbol: "UNP", sector: this.sectors.TRANSPORTATION, currency: "USD", extract: true},
            ]
        },
        ibkr: {},
    }

    /**
     * 
     * @param {number} strategyType 
     * @param {number} accountType 
     * @returns {string}
     */
    static accountStrategyName = (strategyType = this.accountStrategy.GENERAL, accountType = this.accountType.RSP) => {
        if (typeof strategyType === 'number' && typeof accountType === 'number') {
            const strategyShorthand = this.accountStrategyShortHand[strategyType]
            const accountShorthand = this.accountTypeShorthand[accountType]
            return String(`${strategyShorthand}_${accountShorthand}`).toUpperCase()
        }
    }

    /**
     * 
     * @param {number} accountType 
     * @param {number} strategyType 
     * @param {string} id 
     * @param {number} accountNumber 
     */
    static createAccount = (accountType, strategyType, id, accountNumber) => {
        const name = this.accountStrategyName(strategyType, accountType)
        if (name === undefined) {
            throw new Error('failed to create a name')
        }
        window.idaStockVisionTrade.accounts[name] = {
            id,
            accountNumber,
            accountType,
            strategyType,
            currencies: {}
        }

    }

    /**
     * 
     * @param {number} accountType 
     * @param {number} strategyType 
     * @param {number} currency 
     * @param {number} capital 
     * @param {number} capitalPerStock 
     * @param {number} balance 
     */
    static setAccountCurrency = (accountType, strategyType, currency, capital, capitalPerStock, balance) => {
        const name = this.accountStrategyName(strategyType, accountType)
        if (name in window.idaStockVisionTrade.accounts) {
            if (!window.idaStockVisionTrade.accounts[name].currencies) {
                window.idaStockVisionTrade.accounts[name].currencies = {}
            }
            window.idaStockVisionTrade.accounts[name].currencies[this.reversedCurrencies[currency]] = 
                window.idaStockVisionTrade.accounts[name].currencies[this.reversedCurrencies[currency]] || {}
            const obj = window.idaStockVisionTrade.accounts[name].currencies[this.reversedCurrencies[currency]]
            obj.capital = capital || obj.capital
            obj.capitalPerStock = capitalPerStock || obj.capitalPerStock
            obj.balance = balance || obj.balance
        }
    }

    /**
     * 
     * @returns {SVisionTrade}
     */
    static getBrokerageVariables = () => {
        // domain/brokername, accountId, keepAwakeXpaths,
        const host = location.host.includes('questrade') ? 'questrade' : 'ibkr'
        const storage = localStorage.getItem(this.constants.localStorageName) !== null 
            ? JSON.parse(localStorage.getItem(this.constants.localStorageName)) 
            : {}
        storage.brokerage = {
            name: host,
        }

        return storage
    }

    /**
     * 
     * @param {{securityUuid: string; symbol: string; sector: string;}[]} securities 
     * @param {string} accountId 
     * @param {boolean} cashAccount
     */
    static defaultBrokerageVariables = (securities, accountId, cashAccount = false) => {
        /** @type {SVisionTrade} */
        const storage = localStorage.getItem(this.constants.localStorageName) !== null 
            ? JSON.parse(localStorage.getItem(this.constants.localStorageName)) 
            : {}
        if (accountId) {
            storage.accounts = storage.accounts || {}
            const accountStrategyName = cashAccount 
                ? this.accountStrategyName(this.accountStrategy.GENERAL, this.accountType.CASH)
                : this.accountStrategyName(this.accountStrategy.GENERAL, this.accountType.RSP)
            storage.accounts[accountStrategyName] = {
                id: accountId,
                accountType: cashAccount ? this.accountType.CASH : this.accountType.RSP,
                strategyType: this.accountStrategy.GENERAL
            }
        }
        if (securities) {
            storage.securities = storage.securities || {}
            const allSecurityInfoNotDefine = securities.some((security) => !security.securityUuid)
            if (allSecurityInfoNotDefine) {
                throw new Error('define all security information')
            }
            const entries =  securities.reduce((previous, current) => {
                previous[current.symbol.split('.TO')[0].toUpperCase()] = {
                    securityId: current.securityUuid,
                    sector: current.sector
                }
                return previous
            }, {})
            storage.securities = {...storage.securities, ...entries}
        }

        this.storeBrokerageVariables(storage)
    }

    static storeBrokerageVariables = (objectToStore) => {
        localStorage.setItem(this.constants.localStorageName, JSON.stringify(objectToStore))
        this.remoteStorage(objectToStore)
    }

    static backUp = () => {
        // securities, orders and orderHistory for now
        const idaStockVisionTrade = window.idaStockVisionTrade
        const storage = this.getBrokerageVariables()
        storage.accounts = idaStockVisionTrade.accounts
        storage.orders = idaStockVisionTrade.orders
        storage.orderHistory = idaStockVisionTrade.orderHistory
        storage.codes = idaStockVisionTrade.codes
        storage.securities = idaStockVisionTrade.securities
        storage.featureFlags = idaStockVisionTrade.featureFlags

        this.storeBrokerageVariables(storage)
    }

    static remoteStorage = (objectToStore) => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        window.clearTimeout(idaStockVisionTrade.remoteStorageTimeoutInstance)
        idaStockVisionTrade.remoteStorageTimeoutInstance = window.setTimeout(() => {
            try {
                const brokerageName = idaStockVisionTrade.brokerage.name.toLowerCase()
                fetch(`${this.constants.localServer.serverUrl}/trader/reports/trade/${brokerageName}`, {
                    method: 'POST',
                    mode: 'cors',
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify(objectToStore)
                })
            } catch (error) {
                const errorMessage = ['Ida Trader Bot - REMOTE STORAGE', error.toString()]
                console.log(...errorMessage)
                this.notify(errorMessage.join('-'))
            }
        }, 60 * 1000)
    }

    /**
     * 
     * @param {string} code 
     * @param {number} capital 
     * @param {number} strategyType
     * @param {boolean} isUSD
     * @param {boolean} cashAccount
     * @param {number} highRiskThreshold 
     * @param {number} chunkSellThreshold default value is based of optimization simulation
     */
    static setCodeSettings = (code, capital = 0, strategyType = this.accountStrategy.GENERAL, isUSD = false, cashAccount = false, highRiskThreshold = 1, chunkSellThreshold = 0.8) => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        const isTinyCode = ProjectStockVision.vision.PriceAnalysis.isTinyOrIntraProfitPursuit(code)
        const acccountType = cashAccount ? this.accountType.CASH : this.accountType.RSP
        const accountStrategyTypeName = this.accountStrategyName(strategyType, acccountType)
        idaStockVisionTrade.codes[code.toUpperCase()] = {
            capital,
            highRiskThreshold: isTinyCode ? 1 : highRiskThreshold,
            chunkSellThreshold: isTinyCode ? 1 : chunkSellThreshold,
            accountName: accountStrategyTypeName,
            currency: isUSD === true ? this.currencies.USD : undefined
        }

        this.backUp()
    }

    /**
     * 
     * @param {SVisionTrade['brokerage']['name']} brokerage 
     * @returns {string | undefined}
     */
    static getAccessToken = (brokerage = window.idaStockVisionTrade?.brokerage.name) => {
        let accessToken = undefined
        switch(brokerage) {
            case 'questrade':
                const tokenObject = Object.values(sessionStorage)
                    .find((item) => item.includes(this.constants.questrade.tradeProcess.scopeToFindAccessToken))
                if (tokenObject) {
                    accessToken = JSON.parse(tokenObject).access_token
                }
                break;
            default:
        }

        return accessToken
    }

    /**
     * 
     * @param {HTMLElement | number} firstElement 
     * @param {HTMLElement | number} secondElement 
     * @param {boolean} stop 
     * @param {HTMLElement} [backDropElement] 
     * @returns {number[]}
     */
    static keepAwake = (firstElement, secondElement, stop = false, backDropElement) => {
        // switch between 2 elements to keep browser tab active
        if (!stop && ![firstElement, secondElement].every((element) => element instanceof HTMLElement)) {
            throw new Error('Need all elements to keep tab awake')
        }

        if (stop) {
            [firstElement, secondElement].forEach((item) => {
                if (typeof item === 'number') {
                    window.clearInterval(item)
                }
            })
            if (backDropElement instanceof HTMLElement) {
                backDropElement.click()
            }
            return
        }

        const secondIntervalInstance = window.setInterval(()=>{/**@type {HTMLElement}*/ (secondElement).click();/**console.log('second element')*/}, 1000*4);
        const firstIntervalInstance = window.setInterval(()=>{/**@type {HTMLElement}*/ (firstElement).click();/**console.log('first element')*/}, 1000*5);

        return [firstIntervalInstance, secondIntervalInstance]
    }

    static pollLocalServer = () => {
        try {
            const idaStockVisionTrade = window.idaStockVisionTrade
            const brokerageName = idaStockVisionTrade.brokerage.name
            idaStockVisionTrade.keepAwakeInstances = this.keepAwake(this.constants[brokerageName].firstElement(), this.constants[brokerageName].secondElement())
            this.constants[brokerageName].sideMenuBackdrop()?.setAttribute('style','opacity:0')
            const intervalCallback = async () => {
                try {
                    if (idaStockVisionTrade.pollServerInProgress) {
                        return
                    }
                    idaStockVisionTrade.pollServerInProgress = true
                    const payload = new URLSearchParams()
                    payload.set('brokerageName', brokerageName)
                    const resp = await fetch(`${this.constants.localServer.serverUrl}/trader/tradeCheck?${payload.toString()}`, {
                        method: 'GET',
                        mode: 'cors',
                    })
                    /** @type {TradeCheckResponse} */
                    const formattedResp = await resp.json()
                    if (Array.isArray(formattedResp) && formattedResp.length > 0) {
                        window.idaStockVisionTrade.orders.push(...formattedResp)
                        idaStockVisionTrade.pollServerInProgress = false
                        this.backUp()
                        // backup order data in localstorage
                        // start/queue trade operation
                        this.processOrderQueue()
                        return
                    }
                    if (!idaStockVisionTrade.processOrderQueueInProgress && !idaStockVisionTrade.investigateOrderQueueInProgress) {
                        this.investigateOrderQueue()
                    }
                    
                } catch (error) {
                    const errorMessage = ['Ida Trader Bot - POLL LOCAL SERVER', error.toString()]
                    console.log(...errorMessage)
                    if (idaStockVisionTrade.pollServerErrorCount === 0) {
                        this.notify(errorMessage.join('-'))
                        idaStockVisionTrade.pollServerErrorCount++
                    }
                } finally {
                    idaStockVisionTrade.pollServerInProgress = false
                }
            }
            idaStockVisionTrade.pollServerInstance = window.setInterval(intervalCallback, this.constants.pingPongInterval)
            
        } catch (error) {
            console.log('Ida Trader Bot - POLL LOCAL SERVER', error)
        }
    }

    static connectServerSentEvents(brokerageName, retry = false) {
        try {
            const idaStockVisionTrade = window.idaStockVisionTrade
            // TO-DO remove hard coded link and refactor urls to a class or object before use in traderSetup
            const eventSource = new EventSource(`${this.constants.localServer.serverUrl}/trader/events/trade/${brokerageName}`)
            let isConnected = false
            const attemptReconnection = () => {
                setTimeout(() => {
                    console.log('trying to connect to SSE again')
                    this.connectServerSentEvents(brokerageName, true)
                }, 1000*60*0.5)
            }
            eventSource.addEventListener("message", (event) => {console.log(event.data)})
            // TO-DO create retry logic when server is disconnected permanently
            eventSource.addEventListener("error", (event) => {
                console.log('SSE error', event)
                eventSource.close()
                if (retry || isConnected) {
                    attemptReconnection()
                }
            })
            eventSource.addEventListener("open", (event) => {
                isConnected = true
                idaStockVisionTrade.eventSourceInstance = eventSource
            })
            eventSource.addEventListener("order", (event) => {
                /** @type {TradeCheckResponse} */
                const orders = JSON.parse(event.data)
                if (Array.isArray(orders) && orders.length > 0) {
                    window.idaStockVisionTrade.orders.push(...orders)
                    this.backUp()
                    this.processOrderQueue()
                    return
                }
            })
            
        } catch (error) {
            console.log('Trade - CONNECT SERVER SENT EVENTS', error)
        }
    }

    static stopPollLocalServer = () => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        const [first, second] = idaStockVisionTrade.keepAwakeInstances
        clearInterval(window.idaStockVisionTrade.pollServerInstance)
        this.keepAwake(first, second, true)
    }

    /**
     * 
     * @param {string|number} price 
     * @param {number} capitalAmount 
     * @param {boolean} limitToCapital helps us stay under capital amount and not over when needed
     * @returns {number}
     */
    static sharesAmount = (price, capitalAmount, limitToCapital = false) => {
        const result = capitalAmount / Number(price)
        if (limitToCapital) {
            return Math.floor(result)
        }

        return Math.ceil(result)
    }
    
    /**
     * 
     * @param {string} primaryCode 
     * @param {SVisionTrade['brokerage']['name']} brokerageName 
     * @returns {Promise<Response>} 
     */
    static priceCheck = (primaryCode, brokerageName) => {
        // const payload = new URLSearchParams()
        // payload.set('primaryCode', primaryCode)
        // return fetch(`${this.constants.localServer.serverUrl}/trader/priceCheck?${payload.toString()}`, {
        //     method: 'GET',
        //     mode: 'cors',
        // })

        const securityId = window.idaStockVisionTrade.securities[primaryCode].securityId
        const accessToken = this.getAccessToken(brokerageName)
        return this.constants[brokerageName].tradeProcess.getMarketData.fetch(accessToken,securityId)
    }

    static decimalPrecision = ProjectStockVision.vision.decimalPrecision

    /**
     * 
     * @param {string | number} last 
     * @param {string | number} bid 
     * @param {string | number} ask 
     * @param {TradeOrder} order
     * @returns {string|number}
     */
    static priceDecision = (last, bid, ask, order) => {
        // seems like askPrice and Bid price from cboe might not always be available. plan for edge cases
        // in the beiginning of the trading day the last price of a CDR can be 0
        const isTinyOrder = order.code.includes('_TINY')
        const missingBidOrAskPrice = [ask, bid].some((price) => price === undefined)
        let lastPrice = Number(last)
        const bidPrice = Number(bid)
        const askPrice = Number(ask)
        const parametersHasZero = [bidPrice, askPrice].some((price) => price === 0)
        if (lastPrice === 0) {
            switch(order.position) {
                case ProjectStockVision.vision.PriceAnalysis.IN:
                    lastPrice = bidPrice
                    break
                case ProjectStockVision.vision.PriceAnalysis.OUT:
                    lastPrice = askPrice
                    break
                default:
            }
        }
        const lastPriceInMiddle = lastPrice >= bidPrice && lastPrice <= askPrice
        const midAskBidPrice = this.decimalPrecision((bidPrice + askPrice)/2)
        if (parametersHasZero) {
            throw new Error('zero value exists for at least one of the parameters (bidPrice, askPrice)')
        }
        if (isTinyOrder && Boolean(this.feature.tinyPriceDecision)) {
            if (!order.position) {
                return this.decimalPrecision(Math.max(askPrice,bidPrice))
            }

            return this.decimalPrecision(Math.min(askPrice,bidPrice))
        }
        if (!missingBidOrAskPrice && !lastPriceInMiddle) {
            return midAskBidPrice
        }

        return this.decimalPrecision(lastPrice) // decimal places from cboe is more than 2
    }

    /**
     * 
     * @param {string} code 
     * @returns {SVisionTrade["orderHistory"]["string"] | undefined}
     */
    static getLatestOrderedHistory = (code) => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        if (code in idaStockVisionTrade.orderHistory) {
            return idaStockVisionTrade.orderHistory[code]
        }

        return
    }

    /**
     * 
     * @param {string} message 
     * @param {string} subject 
     * @param {string} brokerageName 
     */
    static notify = async (message, subject = this.constants.notification.subjectGeneral, brokerageName = window.idaStockVisionTrade.brokerage.name) => {
        try {
            let brokerageSubject = `${subject} (${brokerageName})`
            const queryParams = new URLSearchParams()
            queryParams.set('subject', brokerageSubject)
            queryParams.set('message', message)
            fetch(`${this.constants.cloudServer.serverUrl}${this.constants.serverApi.notify}?${queryParams.toString()}`, {
                method: 'POST',
            })
        } catch (error) {
            
        }
    }

    /**
     * 
     * @param {TradeOrder[]} orders 
     * @param {string[]} specificCodes 
     * 
     */
    static getProfitLossReturn = (orders = [], fromDateEpoch = 0, specificCodes = []) => {
        // TO-DO switch out profitLoss percentage for geometric mean https://www.investopedia.com/terms/g/geometricmean.asp
        let profitLossAmount = 0
        let profitLossPercentage = 0
        const breakDown = []
        const specificCodesUppercase = specificCodes.map(i => i.toUpperCase())
        /** @type {{[key:string]: TradeOrder}} */
        const orderIdMap = orders.reduce((previousValue, currentValue,) => {
            previousValue[currentValue.orderId] = currentValue
            return previousValue
        }, {})

        orders
            .filter((order) => order.position === false && Date.parse(order.timeSubmitted) > fromDateEpoch && (specificCodes.length === 0 || specificCodesUppercase.includes(order.code)))
            .forEach((order) => {
                const entryOrder = orders
                    .filter(i => i.code === order.code && i.position === true && Date.parse(i.timeSubmitted) < Date.parse(order.timeSubmitted))
                    .at(-1)
                if (!entryOrder) {
                    return
                }
                const entryPrice = Number(entryOrder.priceSubmitted)
                const exitPrice = Number(order.priceSubmitted)
                const entryCost = entryPrice * order.quantity
                const exitIncome = exitPrice * order.quantity
                const percentageDifference = ((exitPrice - entryPrice)/entryPrice) * 100
                const profitLoss = exitIncome - entryCost
                // to handle both past and present data structure
                const entryDate = new Date(entryOrder['ts'] || entryOrder.snapDateTime)
                const entryDateDisplay = 
                    `${entryDate.getDate()}/${entryDate.getMonth() + 1} ${entryDate.getHours()}:${entryDate.getMinutes()}`
                const exitDate = new Date(order['ts'] || order.snapDateTime)
                const exitDateDisplay = 
                    `${exitDate.getDate()}/${exitDate.getMonth() + 1} ${exitDate.getHours()}:${exitDate.getMinutes()}`
                const capitalUtilization = entryOrder.downwardVolatility ? 'half' : 'full'
                const profitCapture = order.profitChunk && order.profitChunk.isValid && order.profitChunk.quantityRemaining > 0 
                    ? 'chunk' 
                    : 'total'

                profitLossAmount += profitLoss
                profitLossPercentage += percentageDifference
                breakDown.push([
                    `${percentageDifference.toFixed(2)}%`,
                    profitLoss.toFixed(2),
                    order.code,
                    entryDateDisplay,
                    exitDateDisplay,
                    capitalUtilization,
                    profitCapture
                ])
            })
        
        return {profitLossAmount, profitLossPercentage, breakDown}
    }

    static fixBrokenOrder = (orderId, cancel = false, backUp = true) => {
        const windowStockVisionTrade = window.idaStockVisionTrade
        if (typeof orderId !== 'string' || orderId === '') {
            throw new Error('not a string')
        }
        const specificOrder = windowStockVisionTrade.orders.find(order => order.orderId === orderId)
        if (specificOrder !== undefined) {
            specificOrder.executed = true
            if (cancel) {
                if (specificOrder.position === false) {
                    windowStockVisionTrade.orderHistory[specificOrder.code].orderId = specificOrder.entryOrderId
                }
                specificOrder.broken = true
            }
            if (backUp) {
                this.backUp()
            }
            return specificOrder
        }

        return
    }

    /**
     * 
     * @param {string} code 
     * @returns {string}
     */
    static getAccountId(code) {
        const codeUpperCase = code.toUpperCase()
        const idaStockVisionTrade = window.idaStockVisionTrade
        const accountName = idaStockVisionTrade.codes[codeUpperCase]?.accountName
        const defaultAccountName = this.accountStrategyName(this.accountStrategy.GENERAL, this.accountType.RSP)
        if (accountName !== undefined) {
            return idaStockVisionTrade.accounts[accountName].id
        }

        return idaStockVisionTrade.accounts[defaultAccountName].id
    }

    static get feature() {
        return window.idaStockVisionTrade.featureFlags
    }

    static get unexecutedOrders() {
        return window.idaStockVisionTrade.orders.filter(order => !order.executed)
    }

    static get todaysOrders() {
        const today = new Date()
        today.setHours(0,0,0,0)
        return window.idaStockVisionTrade.orders.filter(order => Date.parse(order.timeSubmitted) >= today.getTime())
    }

    static get todaysCodes() {
        return this.todaysOrders.reduce((previous,current) => previous.add(current.code), new Set())
    }

    static get ordersTodayWithZeroLastPrice() {
        return this.todaysOrders.filter(order => Number(order.lastPrice) === 0)
    }

    /**
     * 
     * @param {string} name 
     * @returns 
     */
    static toggleFeature(name) {
        if (!(name in this.feature)) {
            console.log(`feature does not exist`)
            return
        }

        window.idaStockVisionTrade.featureFlags[name] = !this.feature[name]
        this.backUp()
        return window.idaStockVisionTrade.featureFlags[name]
    }

    /**
     * 
     * @param {number} numberOfStocks 
     * @param {number} capitalPerStock 
     * @param {number} reserve 
     * @returns {number}
     */
    static workingCapital(numberOfStocks, capitalPerStock, reserve = 20) {
        return numberOfStocks * ProjectStockVision.vision.PriceAnalysis.percentageFinalAmount(capitalPerStock, reserve)
    }

    /**
     * 
     * @param {number} totalCapital 
     * @param {number} capitalPerStock 
     * @param {number} reserve 
     */
    static capitalToAllocate(totalCapital, capitalPerStock, reserve = 20) {
        const numberOfStocks = Math.floor(totalCapital / ProjectStockVision.vision.PriceAnalysis.percentageFinalAmount(capitalPerStock, reserve))
        const reserves = Math.round(numberOfStocks * (capitalPerStock * reserve/100))
        const leftOver = totalCapital - reserves - (numberOfStocks * capitalPerStock)
        return {numberOfStocks, reserves, leftOver}
    }

    /**
     * 
     * @param {string} pattern 
     * @param {SVisionTrade['brokerage']['name']} brokerage 
     */
    static async searchStock(pattern, brokerage = window.idaStockVisionTrade?.brokerage.name) {
        try {
            const res = await this.constants[brokerage].tradeProcess.searchStockCode.fetch(this.getAccessToken(), pattern)
            const resFormatted = await res.json()
            return Promise.resolve(resFormatted)
        } catch (error) {
            return Promise.reject(error)
        }

    }

    static processOrderQueue = async () => {
        //always store orders in localstorage as backup in case of forced logout
        const idaStockVisionTrade = window.idaStockVisionTrade
        if (idaStockVisionTrade.processOrderQueueInProgress) {
            idaStockVisionTrade.newOrdersReceived = true
            return
        }
        idaStockVisionTrade.processOrderQueueInProgress = true
        const orders = idaStockVisionTrade.orders.filter((order) => (order.accepted === undefined || order.accepted === false))
        const brokerageName = idaStockVisionTrade.brokerage.name
        if (orders.length === 0) {
            idaStockVisionTrade.processOrderQueueInProgress = false
            return 
        }

        // sequential promise fulfliment as forEach does not respect asyc/await
        for(const order of orders) {
            try {
                // tO-DO refactore to use pricecheck method
                let accessToken = this.getAccessToken(brokerageName)
                const securityId = idaStockVisionTrade.securities[order.primaryCode].securityId
                /** @type Response */
                const quoteRes = await this.constants[brokerageName].tradeProcess.getMarketData.fetch(accessToken,securityId)
                /** @type QuestradeQuoteResponse[] */
                const quoteResFormatted = await quoteRes.json()
                if (!quoteRes.ok || Array.isArray(quoteResFormatted) && quoteResFormatted.length === 0) {
                    const resText = await quoteRes.text()
                    throw new Error(`cannot retrieve price - ${order.code} - ${resText}`)
                }
                Object.assign(order, quoteResFormatted[0])
                const action = order.position === true ? this.constants[brokerageName].trade.buy : this.constants[brokerageName].trade.sell
                let price = this.priceDecision(order.lastPrice, order.bidPrice, order.askPrice, order)
                const codeSettings = idaStockVisionTrade.codes[order.code]
                const defaultCapital = idaStockVisionTrade.codes[order.code].capital
                const lowRiskCapital = defaultCapital * idaStockVisionTrade.codes[order.code].highRiskThreshold
                const realCapital = order.downwardVolatility ? lowRiskCapital : defaultCapital
                let quantity = order.position === true 
                    ? this.sharesAmount(price, realCapital, codeSettings.currency === this.currencies.USD) 
                    : this.getLatestOrderedHistory(order.code).quantity
                let quantityToRecord = quantity
                const isProfitChunkSell = order.profitChunk !== undefined && order.profitChunk.isValid
                if (quantity === undefined || quantity === 0) {
                    throw new Error(`no quantity to process order - ${order.code}`)
                }
                if (securityId === undefined) {
                    throw new Error(`no security Id to process order - ${order.code}`)
                }
                if (isProfitChunkSell) {
                    const orderedHistory = this.getLatestOrderedHistory(order.code)
                    const visionPriceDeltaReached = ProjectStockVision.vision.percentageDelta(Number(orderedHistory.price), Number(price), true) >= order.profitChunk.minDelta
                    const quantityToSell = Math.ceil(orderedHistory.quantity * idaStockVisionTrade.codes[order.code].chunkSellThreshold)
                    order.profitChunk.quantityRemaining = quantity - quantityToSell
                    quantity = quantityToSell
                    quantityToRecord = order.profitChunk.quantityRemaining
                    if (!visionPriceDeltaReached) {
                        price = this.decimalPrecision(ProjectStockVision.vision.PriceAnalysis.percentageFinalAmount(Number(orderedHistory.price), order.profitChunk.minDelta))
                    }
                    if (quantityToRecord === 0) {
                        // swap out url pathname for regular confirm endpoint
                        order.confirmationLink = order.profitChunk.links.confirm
                    }
                }
                const accountId = this.getAccountId(order.code)
                accessToken = this.getAccessToken(brokerageName)
                const now = new Date().toISOString()
                const res = await this.constants[brokerageName].tradeProcess.submit.fetch(accessToken,securityId,accountId,action,quantity,price)
                /** @type {QuestradeSubmitResponse} */
                const resFormatted = await res.json()
                if (this.constants[brokerageName].trade.orderId in resFormatted) {
                    // setup order object with FE default properties it needs later
                    order.accepted = true // assume it's been accepted with the return of an orderId
                    order.timeSubmitted = now
                    order.orderId = resFormatted[this.constants[brokerageName].trade.orderId]
                    order.quantity = quantity
                    order.priceSubmitted = price
                    order.priceSubmittedHistory = [price]
                    order.checkCount = 0
                    order.executed = false
                    order.modify = false
                    order.partialExecution = false
                    order.accountId = accountId 
                    if (order.position === false) {
                        /* in the case of profit chunk orders, this will also create a chain link that can be navigated whenever
                        eg in -> profit-out -> profit-out -> out */
                        order.entryOrderId = idaStockVisionTrade.orderHistory[order.code]?.orderId
                    }
                    idaStockVisionTrade.orderHistory[order.code] = {
                        quantity: quantityToRecord,
                        orderId: order.orderId,
                        price: undefined, // will be defined on execution status
                    }
                    // backup order data in localstorage
                    this.backUp()
                } else {
                    throw new Error(`no orderId returned - ${order.code} - ${JSON.stringify(resFormatted)}`)
                }

            } catch (error) {
                const errorMessage = ['Ida Trader Bot - PROCESS ORDER QUEUE', error.toString()]
                console.log(...errorMessage)
                this.notify(errorMessage.join('-'))
                order.accepted = true
                order.executed = true
                // backup order data in localstorage
                this.backUp()
                // notify for manual intervention
            }
        }

        idaStockVisionTrade.processOrderQueueInProgress = false

        if (idaStockVisionTrade.newOrdersReceived) {
            idaStockVisionTrade.newOrdersReceived = false
            this.processOrderQueue()
            return
        }
        this.investigateOrderQueue(true)
        
    }

    /**
     * 
     * @param {boolean} defer 
     * @returns 
     */
    static investigateOrderQueue = async (defer = false) => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        if (idaStockVisionTrade.investigateOrderQueueInProgress) {
            return
        }

        if (defer) {
            window.setTimeout(this.investigateOrderQueue, this.constants.orderInspectionDelay)
            return
        }

        idaStockVisionTrade.investigateOrderQueueInProgress = true
        const orders = idaStockVisionTrade.orders
            .filter((order) => (order.accepted === true && order.executed === false && order.modify === false))
        if (orders.length === 0) {
            idaStockVisionTrade.investigateOrderQueueInProgress = false
            return
        }

        
        try {
            let orderToModifyExist = false
            const fromDateISO = new Date(orders.at(0).snapDateTime).toISOString()
            const brokerageName = idaStockVisionTrade.brokerage.name
            const orderStatuses = this.constants[brokerageName].trade.orderStatus
            const accessToken = this.getAccessToken(brokerageName)
            const res = await this.constants[brokerageName].tradeProcess.orders.fetch(accessToken,fromDateISO)
            /** @type {QuestradeOrdersResponse} */
            const formattedRes = await res.json()
            /** @type {{[key: string]: QuestradeOrder}} */
            const brokerageOrdersObject = formattedRes.data.reduce((previous, current) => {
                previous[current[this.constants[brokerageName].trade.orderId]] = current
                return previous
            }, {})
            orders.forEach((order) => {
                try {
                    const orderId = order.orderId
                    if (!(orderId in brokerageOrdersObject)) {
                        throw new Error(`Cannot find orderId - ${orderId}`)
                    }
                    const orderFromBrokerage = brokerageOrdersObject[orderId]
                    // only calculated when going into a position so we do not have a position exit lower than observation price
                    const priceGap = order.position 
                        ? ProjectStockVision.vision.percentageDelta(Number(order.priceSubmittedHistory[0]), Number(order.priceSubmitted), true)
                        : undefined
                    order.statusUpdatedTime = orderFromBrokerage.updatedDateTime
                    switch(orderFromBrokerage.status) {
                        case orderStatuses.executed:
                            order.executed = true
                            idaStockVisionTrade.orderHistory[order.code].price = order.priceSubmitted
                            this.confirmOrderWithLink(order.confirmationLink, order.quantity, priceGap)
                            break
                        case orderStatuses.partial:
                            order.partialExecution = true
                            order.openQuantity = orderFromBrokerage.openQuantity
                            order.filledQuantity = orderFromBrokerage.filledQuantity
                            break
                            // to-do handle edge case of partial execution that never completely executes (price run off buy/sell edge case)
                            // remove break, so that checkCount can be iterated and modify can be triggered
                            // in modify function use openQunatity and quantity to modify buy/sell orders with partialExecution flag
                        case orderStatuses.accepted:
                        case orderStatuses.pending:
                        case orderStatuses.queued:
                        case orderStatuses.activated:
                            const isTinyCode = order.code.includes('_TINY') && !order.position && Boolean(this.feature.tinySlowSpeed) && !order.immediateExecution
                            const localModifyThreshold = isTinyCode ? (60/5) * 60 : this.constants.modifyThreshold
                            if (order.checkCount >= localModifyThreshold) {
                                order.modify = true
                                orderToModifyExist = true
                            }
                            order.checkCount++
                            break
                        default:
                            throw new Error(`order status is bad - ${orderId} - - ${JSON.stringify(formattedRes)}`)
                        
                    }
                } catch (error) {
                    console.log('Ida Trader Bot', error)
                }
            })
            // backup order data in localstorage
            this.backUp()
            
            idaStockVisionTrade.investigateOrderQueueInProgress = false
            if (orderToModifyExist) {
                this.modifyOrders()
            }
            // you can trigger modifying orders around here
            // polling will trigger this function
        } catch (error) {
            const errorMessage = ['Ida Trader Bot - INVESTIGATE ORDER QUEUE', error.toString()]
            console.log(...errorMessage)
            this.notify(errorMessage.join('-'))
            idaStockVisionTrade.investigateOrderQueueInProgress = false
        }
    }

    /**
     * 
     * @param {string} link 
     * @param {number | undefined} sharesQuantity 
     * @param {number | undefined} priceGap 
     */
    static confirmOrderWithLink = async (link, sharesQuantity, priceGap) => {
        try {
            const url = new URL(link)
            const code = url.searchParams.has('code') 
                ? ProjectStockVision.vision.PriceAnalysis.primaryCode(url.searchParams.get('code')) 
                : undefined
            if (sharesQuantity !== undefined) {
                url.searchParams.set('quantity', sharesQuantity.toString())
            }

            if (priceGap !== undefined && Number.isFinite(priceGap)) {
                const positionPrice = Number(url.searchParams.get('price'))
                const adjustedPositionPrice = ProjectStockVision.vision.PriceAnalysis.percentageFinalAmount(positionPrice, priceGap)
                url.searchParams.set('originalPrice', positionPrice.toString())
                url.searchParams.set('price', adjustedPositionPrice.toString())
            }

            await fetch(`${url.toString()}`, {
                method: 'GET',
                mode: 'cors',
            })
            
            if (code !== undefined) {
                fetch(`${this.constants.localServer.serverUrl}/trader/notification/executed/${code}`, {
                    method: 'POST',
                    mode: 'cors',
                })
            }
        } catch (error) {
            const errorMessage = ['Ida Trader Bot - CONFIRM ORDER WITH LINK', error.toString()]
            console.log(...errorMessage)
            this.notify(errorMessage.join('-'))
        }
    }

    static modifyOrders = async () => {
        // get list of orders to modify
        // price check each
        // send modify request
        // update orderId
        // reset order details to be picked up for later investigation
        // investigate
        const idaStockVisionTrade = window.idaStockVisionTrade
        if (idaStockVisionTrade.modifyOrderQueueInProgress) {
            return
        }
        idaStockVisionTrade.modifyOrderQueueInProgress = true
        const orders = idaStockVisionTrade.orders
            .filter((order) => (order.accepted === true && order.executed === false && order.modify === true))
        const brokerageName = idaStockVisionTrade.brokerage.name
        if (orders.length === 0) {
            idaStockVisionTrade.modifyOrderQueueInProgress = false
            return
        }

        for(const order of orders) {
            try {
                const newPricesResponse = await this.priceCheck(order.primaryCode, brokerageName)
                /** @type {QuestradeQuoteResponse[]} */
                const newPriceJson = await newPricesResponse.json()
                const newPrice = this.priceDecision(newPriceJson[0].lastPrice, newPriceJson[0].bidPrice, newPriceJson[0].askPrice, order)
                const codeSettings = idaStockVisionTrade.codes[order.code]
                const defaultCapital = idaStockVisionTrade.codes[order.code].capital
                const lowRiskCapital = defaultCapital * idaStockVisionTrade.codes[order.code].highRiskThreshold
                const realCapital = order.downwardVolatility ? lowRiskCapital : defaultCapital
                const isProfitChunkSell = order.profitChunk !== undefined && order.profitChunk.isValid
                const quantity = order.position === true 
                    ? this.sharesAmount(newPrice, realCapital, codeSettings.currency === this.currencies.USD) 
                    : order.quantity
                let quantityToRecord = quantity
                if (quantity === undefined || quantity === 0) {
                    order.accepted = true
                    order.executed = true
                    throw new Error(`MODIFY ORDERS - no quantity to process - ${order.code}`)
                }
                if (newPrice === order.priceSubmitted) {
                    order.checkCount = 0
                    order.modify = false
                    continue
                }
                if (isProfitChunkSell) {
                    quantityToRecord = order.profitChunk.quantityRemaining
                }
                const accessToken = this.getAccessToken(brokerageName)
                const now = new Date().toISOString()
                const accountId = order.accountId
                const res = await this.constants[brokerageName].tradeProcess.modify.fetch(accessToken, order.orderId, accountId, quantity, newPrice)
                /** @type {QuestradeSubmitResponse} */
                const formattedRes = await res.json()
                if (this.constants[brokerageName].trade.orderId in formattedRes) {
                    // reset order details for next investigation
                    order.accepted = true
                    order.timeSubmitted = now
                    order.priceSubmitted = newPrice
                    order.priceSubmittedHistory.push(newPrice)
                    order.rootOrderId = order.orderId
                    order.orderId = formattedRes[this.constants[brokerageName].trade.orderId]
                    order.quantity = quantity
                    order.checkCount = 0
                    order.executed = false
                    order.modify = false
                    idaStockVisionTrade.orderHistory[order.code] = {
                        quantity: quantityToRecord,
                        orderId: order.orderId,
                        price: undefined
                    }
                    // backup order data in localstorage
                    this.backUp()
                } else {
                    // most likely has executed already so let it go through another investigation cycle
                    order.checkCount = 0
                    order.modify = false
                    throw new Error(`MODIFY ORDERS - no orderId returned - ${order.code} - ${JSON.stringify(formattedRes)}`)
                }

            } catch (error) {
                order.modify = false
                const errorMessage = ['Ida Trader Bot - MODIFY ORDER QUEUE', error.toString()]
                console.log(...errorMessage)
                this.notify(errorMessage.join('-'))
            }
        }

        idaStockVisionTrade.modifyOrderQueueInProgress = false
    }

    /**
     * 
     * @param {TradeOrder} order 
     */
    static cancelOrder = async (order) => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        const brokerageName = idaStockVisionTrade.brokerage.name
        const accessToken = this.getAccessToken(brokerageName)
        try {
            /** @type {Response} */
            const res = await this.constants[brokerageName].tradeProcess.cancelOrder.fetch(accessToken, order.orderId)
            if (!res.ok) {
                const resText = await res.text()
                // status code 404 & 400-ish isn't rejected in the fetch promise
                throw new Error(resText)
            }
            this.fixBrokenOrder(order.orderId)
            
        } catch (error) {
            const errorMessage = ['Ida Trader Bot - CANCEL ORDER', error.toString()]
            console.log(...errorMessage)
        }

    }

    static pushQuotesToVision = (ignoreMarketTime = false) => {
        const idaStockVisionTrade = window.idaStockVisionTrade
        const brokerageName = idaStockVisionTrade.brokerage.name
        const securitiesToExtract = this.constants[brokerageName].securityIds
            .reduce((previous, current) => {
                if (current.extract) {
                    previous.push(current.securityUuid)
                }
                return previous
            }, [])

        if (idaStockVisionTrade.featureFlags.extractQuotes 
            && idaStockVisionTrade.extractQuotesIntervalInstance === undefined
            && securitiesToExtract.length > 0
        ) {
            const vision = ProjectStockVision.vision
            const nowInWholeMinute = new Date()
            nowInWholeMinute.setSeconds(0,0)
            const minuteToStart = nowInWholeMinute.getTime() + (2 * vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS)
            const timeOutSeconds = minuteToStart - Date.now()
            const intervalSeconds = vision.PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS / 4

            window.setTimeout(() => {
                window.idaStockVisionTrade.extractQuotesIntervalInstance = window.setInterval(async () => {
                    const marketStartTime = new Date()
                        .setHours(...ProjectStockVision.vision.PriceAnalysis.marketStartTime(), 0)
                    const marketEndTime = new Date()
                        .setHours(...ProjectStockVision.vision.PriceAnalysis.marketEndTime(), 0)
                    const now = Date.now()
                    
                    // exit when time is outside of market trading time
                    if (!ignoreMarketTime && (now < marketStartTime || now > marketEndTime)) {
                        console.log('Market not open')
                        return
                    }
                    
                    try {
                        const accessToken = this.getAccessToken(brokerageName)
                        /** @type {Response} */
                        const res = await this.constants[brokerageName].tradeProcess.getMarketData.fetch(accessToken, securitiesToExtract)
                        const resFormatted = await res.json()
                        if (resFormatted.length === 0) {
                            throw new Error('Empty array returned')
                        }
                        fetch(`${this.constants.localServer.serverUrl}/trader/notification/quotes`, {
                            method: 'POST',
                            mode: 'cors',
                            headers: {"Content-Type": "application/json"},
                            body: JSON.stringify(resFormatted)
                        })
                        // console.log(Date.now(), resFormatted)
                        
                    } catch (error) {
                        const errorMessage = ['Ida Trader Bot - PUSH QUOTES TO VISION', error.toString()]
                        console.log(...errorMessage)
                    }
                }, intervalSeconds)
            }, timeOutSeconds)
            console.log('QUOTE EXTRACTION READY')

        }
    }

    static setUp = () => {
        try {
            const brokerageVariables = this.getBrokerageVariables()
            window.idaStockVisionTrade = {
                pollServerInProgress: false,
                processOrderQueueInProgress: false,
                investigateOrderQueueInProgress: false,
                modifyOrderQueueInProgress: false,
                newOrdersReceived: false,
                pollServerInstance: undefined,
                pollServerErrorCount: 0,
                keepAwakeInstances: [],
                eventSourceInstance: undefined,
                investigateIntervalInstance: undefined,
                remoteStorageTimeoutInstance: undefined,
                orders: [],
                orderHistory: {},
                codes: {},
                featureFlags: {
                    tinySlowSpeed: false,
                    tinyPriceDecision: false,
                    extractQuotes: false,
                },
                tools: {
                    start: StockVisionTrade.start,
                    stop: StockVisionTrade.stop,
                    define: StockVisionTrade.defaultBrokerageVariables,
                    process: StockVisionTrade.processOrderQueue,
                    investigate: StockVisionTrade.investigateOrderQueue,
                    modify: StockVisionTrade.modifyOrders,
                    api: StockVisionTrade.constants.questrade.tradeProcess,
                    priceDecision: StockVisionTrade.priceDecision,
                    decimalPrecision: StockVisionTrade.decimalPrecision,
                    sharesAmount: StockVisionTrade.sharesAmount,
                    getAccessToken: StockVisionTrade.getAccessToken,
                    notify: StockVisionTrade.notify,
                    keepAwake: StockVisionTrade.keepAwake,
                    backUp: StockVisionTrade.backUp,
                    setCodeSettings: StockVisionTrade.setCodeSettings,
                    getProfitLossReturn: StockVisionTrade.getProfitLossReturn,
                },
                ...brokerageVariables,
            }
            window.addEventListener('beforeunload', () => {
                // To-do swap beforunload even before deprecation - https://developer.chrome.com/docs/web-platform/page-lifecycle-api#testing_your_app_in_the_frozen_and_discarded_states
                const message = `Browser tab has been closed. Please investigate`
                this.notify(message, undefined, brokerageVariables.brokerage.name)
            })
        } catch (error) {
            console.log(`Ida Trader Bot - SETUP - ${error.toString()}`)
        }

    }

    static start = (noServerConnection = false, ignoreMarketTime = false) => {
        const isEndOfDay = new Date().getHours() >= 16
        this.setUp()
        if (!noServerConnection) {
            // this.pollLocalServer()
            const idaStockVisionTrade = window.idaStockVisionTrade
            const brokerageName = idaStockVisionTrade.brokerage.name
            idaStockVisionTrade.keepAwakeInstances = this.keepAwake(this.constants[brokerageName].firstElement(), this.constants[brokerageName].secondElement())
            this.constants[brokerageName].sideMenuBackdrop()?.setAttribute('style','opacity:0')
            this.connectServerSentEvents(brokerageName)

            idaStockVisionTrade.investigateIntervalInstance = window.setInterval(() => {
                if (!idaStockVisionTrade.processOrderQueueInProgress && !idaStockVisionTrade.investigateOrderQueueInProgress) {
                    this.investigateOrderQueue()
                }
            }, this.constants.pingPongInterval)
            this.pushQuotesToVision(ignoreMarketTime)
        }
        console.log(`monitor inspection: ${this.monitorReport(isEndOfDay)}`)
    }

    static stop = () => {
        // this.stopPollLocalServer()
        const idaStockVisionTrade = window.idaStockVisionTrade
        const brokerageName = idaStockVisionTrade.brokerage.name
        const [first, second] = idaStockVisionTrade.keepAwakeInstances
        if (idaStockVisionTrade.eventSourceInstance !== undefined) {
            idaStockVisionTrade.eventSourceInstance.close()
        }
        clearInterval(idaStockVisionTrade.investigateIntervalInstance)
        clearInterval(idaStockVisionTrade.extractQuotesIntervalInstance)
        idaStockVisionTrade.extractQuotesIntervalInstance = undefined
        this.keepAwake(first, second, true, this.constants[brokerageName].sideMenuBackdrop())
    }

    static monitorReport(isEndOfDay = false, maxCapital = 5000) {
        const idaStockVisionTrade = window.idaStockVisionTrade
        const tradingDayTotalHours = 6.5
        const today = new Date()
        const executionCheck = idaStockVisionTrade.orders.every(order => order.executed === true)
        const codePrimaryCapital = Object.entries(idaStockVisionTrade.codes).reduce((previous, current) => {
            const primaryCode = current[0].split('_')[0]
            if (!(primaryCode in previous)) {
                previous[primaryCode] = current[1].capital
                return previous
            }
            
            previous[primaryCode] += current[1].capital
            return previous
        }, {})
        const capitalCheck = Object.values(codePrimaryCapital).every(item => item <= maxCapital)
        const projectStockVisionCheck = typeof ProjectStockVision === 'function'
        const accountsCheck = Object.keys(idaStockVisionTrade.accounts).every(i => /rsp|cash/.test(i))
        const accessTokenCheck = typeof this.getAccessToken(idaStockVisionTrade.brokerage.name) === 'string'
        const result = {executionCheck, capitalCheck, projectStockVisionCheck, accountsCheck, accessTokenCheck}
        console.log(result)

        return Object.values(result).every(item => item === true)
    }

}

module.exports = {
    ProjectStockVision,
    StockVisionTrade,
}