//@ts-check
const { ProjectStockVision } = require('@/token/scripts/components/stockvision')

describe('Vision', () => {
    test('random test', () => {
        const Vision = ProjectStockVision.vision
        expect(ProjectStockVision.vision.sanitizePrice('$12,000')).toBe('12000')
        expect(Vision.PriceAnalysis[Vision.PriceAnalysis.REVERSED_ACTION['in']]).toBe(true)
        expect(Vision.numberIsWithinOneDirectionalRange(0.3,0.61,0.3)).toBe(false)
    })

    describe('Sanity values', () => {
        const Vision = ProjectStockVision.vision
        test('Market times - stocks', () => {
            expect(Vision.PriceAnalysis.marketStartTime(false)).toStrictEqual([9,30,0])
            expect(Vision.PriceAnalysis.marketEndTime(false)).toStrictEqual([16,0,0])
        })

        test('Market times - crypto', () => {
            expect(Vision.PriceAnalysis.marketStartTime(true)).toStrictEqual([0,0,0])
            expect(Vision.PriceAnalysis.marketEndTime(true)).toStrictEqual([23,59,59])
        })

        test('System trading times - stocks', () => {
            expect(Vision.PriceAnalysis.tradingStartTime(false)).toStrictEqual([9,31,0])
            expect(Vision.PriceAnalysis.tradingEndTime(false)).toStrictEqual([15,59,0])
        })

        test('System times - crypto', () => {
            expect(Vision.PriceAnalysis.tradingStartTime(true)).toStrictEqual([0,1,0])
            expect(Vision.PriceAnalysis.tradingEndTime(true)).toStrictEqual([23,58,0])
        })   
    })

    describe('Bleeding intra profit', () => {
        const Vision = ProjectStockVision.vision
        const goodTime = new Date().setHours(12,0,0,0)
        const badTimeOne = new Date().setHours(9,32,0,0)
        const badTimeTwo = new Date().setHours(15,52,0,0)
        test('below threshold & profitable', () => {
            expect(Vision.intraBleedingProfit(343.6,343.46,343.88,345.2,0.6,true,goodTime)).toBeTruthy()
        })
        
        test('below threshold & no profit', () => {
            expect(Vision.intraBleedingProfit(343.6,343.46,343.88,345.2,0.6,false,goodTime)).toBeFalsy()
        })
        
        test('logic deactivated by threshold', () => {
            expect(Vision.intraBleedingProfit(343.6,343.46,343.88,345.2,0,true,goodTime)).toBeFalsy()
        })
        
        test('missing previous close price', () => {
            expect(Vision.intraBleedingProfit(343.6,undefined,343.88,345.2,0.6,true,goodTime)).toBeFalsy()
        })
        test('below threshold & profitable & missing open price', () => {
            expect(Vision.intraBleedingProfit(343.6,343.46,undefined,345.2,0.6,true,goodTime)).toBeTruthy()
        })
        test('below threshold & profitable & badtimeOne', () => {
            expect(Vision.intraBleedingProfit(343.6,343.46,343.88,345.2,0.6,true,badTimeOne)).toBeFalsy()
        })
        test('below threshold & profitable & badtimeTwo', () => {
            expect(Vision.intraBleedingProfit(343.6,343.46,343.88,345.2,0.6,true,badTimeTwo)).toBeFalsy()
        })
    })

     describe('loss threshold', () => {
        const PriceAnalysis = ProjectStockVision.vision.PriceAnalysis
        const goodTime = new Date().setHours(12,0,0,0)
        const badTimeOne = new Date().setHours(9,32,0,0)
        const badTimeTwo = new Date().setHours(15,52,0,0)
        const currentPrice = {price: 45, epochDate: goodTime, flags: [], date: ''}
        const currentPosition = {price: 70, _price: 70, position: true, epochDate: new Date().setHours(6,0,0,0), date: ''}
        
        test('regular loss at good time', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {settings: {[code]: {lossThreshold: 0.7}}}
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.targetedLossAcquired(code)).toBeTruthy()
        })

        test('no loss at good time', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {settings: {[code]: {lossThreshold: 0.7}}}
            currentPrice.price = 72
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.targetedLossAcquired(code)).toBeFalsy()
        })

        test('intra loss at bad time one', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {settings: {[code]: {lossThreshold: 0.7}}}
            currentPrice.price = 50
            currentPrice.epochDate = badTimeOne
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.targetedLossAcquired(code)).toBeFalsy()
        })

        test('intra loss at bad time one', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {settings: {[code]: {lossThreshold: 0.7}}}
            currentPrice.price = 50
            currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.targetedLossAcquired(code)).toBeFalsy()
        })
     })

     describe('intra threshold met', () => {
        const PriceAnalysis = ProjectStockVision.vision.PriceAnalysis
        const goodTime = new Date().setHours(13,0,0,0)
        const badTimeOne = new Date().setHours(9,32,0,0)
        const badTimeTwo = new Date().setHours(15,41,0,0)
        const currentPrice = {price: 45, epochDate: goodTime, flags: [], date: ''}
        const currentPosition = {price: 70, _price: 70, position: true, epochDate: new Date().setHours(6,0,0,0), date: ''}

        
        test('bad time one', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {}}}
            // currentPrice.price = 50
            // currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.intraTargetedThresholdMet(badTimeOne)).toBeFalsy()
        })
        
        test('bad time two', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {}}}
            // currentPrice.price = 50
            // currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.intraTargetedThresholdMet(badTimeTwo)).toBeFalsy()
        })

        test('good time & profit', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {high: {price: 90}, low: {price: 30}}}}
            currentPrice.price = 87
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.intraTargetedThresholdMet(goodTime)).toBeTruthy()
        })

        test('good time & loss', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {high: {price: 50}, low: {price: 20}}}}
            currentPrice.price = 48
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.intraTargetedThresholdMet(goodTime)).toBeFalsy()
        })
     })

     describe('intra - exitByTradingEndTime', () => {
        const PriceAnalysis = ProjectStockVision.vision.PriceAnalysis
        const goodTime = new Date().setHours(15,44,0,0)
        const badTimeOne = new Date().setHours(9,32,0,0)
        const badTimeTwo = new Date().setHours(15,51,0,0)
        const currentPrice = {price: 45, epochDate: goodTime, flags: [], date: ''}
        const currentPosition = {price: 30, _price: 30, position: true, epochDate: new Date().setHours(6,0,0,0), date: ''}

        
        test('good time one - profit', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {}}}
            // currentPrice.price = 50
            // currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.exitByTradingEndTime(goodTime)).toBeTruthy()
        })

        test('good time one - loss', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {}}}
            currentPrice.price = 28
            // currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.exitByTradingEndTime(goodTime)).toBeFalsy()
        })

        test('bad time one - profit', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {}}}
            currentPrice.price = 50
            // currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.exitByTradingEndTime(badTimeOne)).toBeFalsy()
        })

        test('bad time two - profit', () => {
            const code = 'amzn_intra'
            window.idaStockVision = {priceStore: {marketHighLowRange: {}}}
            currentPrice.price = 50
            // currentPrice.epochDate = badTimeTwo
            const analysis = new PriceAnalysis([],currentPrice,currentPosition,false,Infinity,Infinity,'1hour','3min',code)
            expect(analysis.exitByTradingEndTime(badTimeTwo)).toBeFalsy()
        })
        
     })
})