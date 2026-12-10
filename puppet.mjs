import { loadEnvFile } from 'node:process';
loadEnvFile('./.env');
import puppeteer from 'puppeteer';
import { ProjectStockVision } from './www/token/scripts/components/stockvision.js'
// Or import puppeteer from 'puppeteer-core';
// import dotenv from 'dotenv';
// dotenv.config()

const PriceAnalysis = ProjectStockVision.vision.PriceAnalysis

const stocks = [
  // {
  //   website: PriceAnalysis.QUOTE_WEBSITES.LIVE_COIN_WATCH,
  //   urlCode: 'toby-TOBY',
  //   primaryCode: 'toby',
  //   exchange: '',
  //   script: () => {
  //     ProjectStockVision.visionLarge('toby',0.1,0.1,1,true,undefined,undefined,'10min','2min',true)
  //   }
  // },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'ibkr',
    primaryCode: 'ibkr',
    exchange: PriceAnalysis.EXCHANGES.NASDAQ,
    script: () => {
      ProjectStockVision.visionIntra('ibkr', undefined, 0.89)
      ProjectStockVision.visionAnomaly('ibkr')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'ndaq',
    primaryCode: 'ndaq',
    exchange: PriceAnalysis.EXCHANGES.NASDAQ,
    script: () => {
      ProjectStockVision.visionIntra('ndaq', undefined, 0.89)
      ProjectStockVision.visionAnomaly('ndaq')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'aapl',
    primaryCode: 'aapl',
    exchange: PriceAnalysis.EXCHANGES.NASDAQ,
    script: () => {
      ProjectStockVision.visionIntra('aapl', undefined, 1.04)
      ProjectStockVision.visionAnomaly('aapl')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'amzn',
    primaryCode: 'amzn',
    exchange: PriceAnalysis.EXCHANGES.NASDAQ,
    script: () => {
      ProjectStockVision.visionIntra('amzn', undefined, 1.08)
      ProjectStockVision.visionAnomaly('amzn')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'vz',
    primaryCode: 'vz',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      ProjectStockVision.visionIntra('vz', undefined, 0.86)
      ProjectStockVision.visionAnomaly('vz')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'gev',
    primaryCode: 'gev',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      // ProjectStockVision.visionLarge('gev',2,2,1.25,false,3,undefined,'1day','5min')
      ProjectStockVision.visionIntra('gev', undefined, 0.98)
      ProjectStockVision.visionAnomaly('gev')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'pfe',
    primaryCode: 'pfe',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      // ProjectStockVision.visionLarge('pfe_small',0.8,0.5,1.88,false,0.81,undefined,'4hour','5min')
      ProjectStockVision.visionIntra('pfe', undefined, 0.94)
      ProjectStockVision.visionAnomaly('pfe')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'xom',
    primaryCode: 'xom',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      ProjectStockVision.visionIntra('xom', undefined, 1.11)
      ProjectStockVision.visionAnomaly('xom')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'cvx',
    primaryCode: 'chev',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      ProjectStockVision.visionIntra('chev', undefined, 1.2)
      ProjectStockVision.visionAnomaly('chev')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'wmt',
    primaryCode: 'wmt',
    exchange: PriceAnalysis.EXCHANGES.NASDAQ,
    script: () => {
      ProjectStockVision.visionIntra('wmt', undefined, 1.14)
      ProjectStockVision.visionAnomaly('wmt')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'cost',
    primaryCode: 'cost',
    exchange: PriceAnalysis.EXCHANGES.NASDAQ,
    script: () => {
      ProjectStockVision.visionIntra('cost', undefined, 0.75)
      ProjectStockVision.visionAnomaly('cost')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'jnj',
    primaryCode: 'jnj',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      ProjectStockVision.visionIntra('jnj', undefined, 0.94)
      ProjectStockVision.visionAnomaly('jnj')
    }
  },
  {
    website: PriceAnalysis.QUOTE_WEBSITES.LOCAL,
    urlCode: 'unp',
    primaryCode: 'unp',
    exchange: PriceAnalysis.EXCHANGES.NYSE,
    script: () => {
      ProjectStockVision.visionIntra('unp', undefined, 0.99)
      ProjectStockVision.visionAnomaly('unp')
    }
  },
]

const generateUrl = (website, urlCode, exchange) => {
  const site = website.toLowerCase()
  switch(true) {
    case site.includes(PriceAnalysis.QUOTE_WEBSITES.LOCAL):
      return `http://localhost:9000/token/template/vision.html?code=${urlCode}&exchange=${exchange}`
    case site.includes(PriceAnalysis.QUOTE_WEBSITES.LIVE_COIN_WATCH):
      return `https://livecoinwatch.com/price/${urlCode}`
    case site.includes(PriceAnalysis.QUOTE_WEBSITES.WEBULL):
      return `https://www.webull.com/quote/${exchange}-${urlCode}`
    case site.includes(PriceAnalysis.QUOTE_WEBSITES.GOOGLE):
      // https://scrapebadger.com/blog/google-finance-api-what-happened-to-it-and-what-to-use-in-2026
      return `https://www.google.com/finance/quote/${urlCode.toUpperCase()}:${exchange.toUpperCase()}`
    default:
      return undefined
  }
}

const setupStocks = async (stocks) => {
  let loadedCounter = 0
  const now = Date.now()
  const todaySevenInTheMorning = new Date().setHours(7,0,0,0)
  const RestartInMiliseconds = (todaySevenInTheMorning + PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS) - now
  const dateTodayFormatted = ProjectStockVision.vision.PriceAnalysis.dateStringFormat(Date.now(), 'M/D h:m')

  // Local storage usage https://scrapingant.com/blog/puppeteer-local-storage
  // Launch the browser and open a new blank page.
  const browser = await puppeteer.launch({headless: false, args: ['--disable-features=LocalNetworkAccessChecks'], debuggingPort: process.env.BROWSER_DEBUGGING_PORT_VISION})
  // only permissions exposed by puppeteer will work. For unsupported permissions use Page.createCDPSession
  await browser.setPermission('*', ...[{permission: {name: 'notifications'}, state: 'granted'}])

  for(const stock of stocks) {
    try {
      const url = generateUrl(stock.website, stock.urlCode, stock.exchange)
      // const url = 'http://localhost:9000/'
      const page = await browser.newPage({type: 'window'})
      await page.setViewport(null);
      await page.resize({ contentWidth: 1040, contentHeight: 836 })
      await page.goto(url)
      if (stock.website === PriceAnalysis.QUOTE_WEBSITES.WEBULL) {
        const cookieRejectButton = await page.$('[data-i18n-key="H5_BIZ_CONCENT_0005"]')
        if (cookieRejectButton !== null) {
          await cookieRejectButton.click()
        }
      }
      if (stock.website === PriceAnalysis.QUOTE_WEBSITES.GOOGLE) {
        const newsContainer = await page.locator('div.rCBCQb.LB5mpd').wait()
      }

      await page.evaluate(ProjectStockVision.toString())
      await page.evaluate(stock.script)
      loadedCounter++
    } catch (error) {
      console.error('Setup stocks',error)
    }
  }
  console.log(`Finished loading ${loadedCounter}/${stocks.length} stocks - ${dateTodayFormatted}`)

  setTimeout(async () => {
    await browser.close()
    console.log('Closed browser session & restarting stocks setup')
    setupStocks(stocks)
  }, RestartInMiliseconds)
}

// Local storage usage https://scrapingant.com/blog/puppeteer-local-storage
// Launch the browser and open a new blank page.
// const browser = await puppeteer.launch({headless: false, args: ['--disable-features=LocalNetworkAccessChecks']})
// only permissions exposed by puppeteer will work. For unsupported permissions use Page.createCDPSession
// await browser.setPermission('*', ...[{permission: {name: 'notifications'}, state: 'granted'}])
// await browser.setPermission('https://livecoinwatch.com', ...[{permission: {name: 'notifications'}, state: 'granted'}])
// const browser2 = await puppeteer.launch({headless: false})

// const page1 = await browser.newPage();
// const page2 = await browser.newPage({type: 'window',  windowBounds: {height: 500, width: 800}});

// await page1.goto('https://livecoinwatch.com/price/toby-TOBY');
// await page2.goto('https://google.com');
// await page1.goto('https://www.webull.com/quote/nasdaq-aapl');
// await page2.goto('https://www.webull.com/quote/nasdaq-amzn');

// await page1.evaluate(ProjectStockVision.toString());
// await page1.evaluate(() => {
//   ProjectStockVision.visionLarge('toby',0.1,0.1,1,true,undefined,undefined,'10min','2min',true)
// });

setupStocks(stocks)


// const context = await browser.createBrowserContext();

// const page1 = await context.newPage();
// const page2 = await context.newPage();

// await page1.goto('https://google.com');
// await page2.goto('https://facebook.com');



// const page = await browser.newPage();

// // Navigate the page to a URL.
// await page.goto('https://developer.chrome.com/');

// // Set screen size.
// await page.setViewport({width: 1080, height: 1024});

// // Open the search menu using the keyboard.
// await page.keyboard.press('/');

// // Type into search box using accessible input name.
// await page.locator('::-p-aria(Search)').fill('automate beyond recorder');

// // Wait and click on first result.
// await page.locator('.devsite-result-item-link').click();

// // Locate the full title with a unique string.
// const textSelector = await page
//   .locator('::-p-text(Customize and automate)')
//   .waitHandle();
// const fullTitle = await textSelector?.evaluate(el => el.textContent);

// // Print the full title.
// console.log('The title of this blog post is "%s".', fullTitle);

// await browser.close();