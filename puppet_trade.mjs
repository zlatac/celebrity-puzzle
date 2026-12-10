import { loadEnvFile } from 'node:process';
loadEnvFile('./.env');
import readline from 'node:readline';
// import puppeteer from 'puppeteer';
import puppeteer from 'puppeteer-extra'; // https://www.browserless.io/blog/bypass-cloudflare-with-puppeteer
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import axios from 'axios';
import { ProjectStockVision, StockVisionTrade } from './www/token/scripts/components/stockvision.js'
// Or import puppeteer from 'puppeteer-core';
puppeteer.use(StealthPlugin())

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

let page
let retryCounter = 0
const Enums = {
  cssSelectors: {
    AUTHENTICATOR: '[data-qt="providerRadio"][value="Authenticator"]'
  }
}

async function generateTOTP(secret) {
  function base32ToBytes(base32) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let bits = "";
    let bytes = [];
    base32 = base32.replace(/[\s=]/g, "").toUpperCase();
    for (let i = 0; i < base32.length; i++) {
      const val = chars.indexOf(base32.charAt(i));
      if (val === -1) continue;
      bits += val.toString(2).padStart(5, "0");
    }
    for (let i = 0; i + 8 <= bits.length; i += 8) {
      bytes.push(parseInt(bits.substring(i, i + 8), 2));
    }
    return new Uint8Array(bytes);
  }

  try {
    const keyBytes = base32ToBytes(secret);
    if (keyBytes.length === 0) {
      return "ERROR";
    }
    const key = await crypto.subtle.importKey(
      "raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]
    );
    const counter = Math.floor(Date.now() / 1000 / 30);
    const buffer = new ArrayBuffer(8);
    new DataView(buffer).setUint32(4, counter);
    const hmac = new Uint8Array(await crypto.subtle.sign("HMAC", key, buffer));
    const offset = hmac[hmac.length - 1] & 0xf;
    const code = ((hmac[offset] & 0x7f) << 24) | ((hmac[offset+1] & 0xff) << 16) | ((hmac[offset+2] & 0xff) << 8) | (hmac[offset+3] & 0xff);
    
    return (code % 1000000).toString().padStart(6, "0");
  } catch (e) {
     return "HTTPS REQ"; 
    }
}

const notify =  async (subject = '', message, brokerageName = '') => {
    try {
        let subjectPrefix = '[AUTOMATION] NOTIFICATION'
        subjectPrefix = brokerageName !== '' ? `${subjectPrefix} (${brokerageName})` : subjectPrefix
        const response = await axios.post(`https://styleminions.co/api/trader/notify`, {
            subject: `${subjectPrefix} ${subject}`,
            message: `${message}`,
        }) 
    } catch (error) {
        console.log(error)
    }
}

const setupBrokerage = async () => {
  let browser
  let isUsingVisionBrowserInstance = false
  const today = new Date()
  const now = today.getTime()
  const todayNineInTheMorning = today.setHours(9,0,0,0)
  const todayIsFriday = today.getDay() === 5
  const todayIsSaturday = today.getDay() === 6
  const weekendMultiplier = todayIsFriday 
    ? 3 
    : todayIsSaturday 
      ? 2 
      : 1
  const PriceAnalysis = ProjectStockVision.vision.PriceAnalysis
  const futureTime = todayNineInTheMorning + (PriceAnalysis.TWENTYFOUR_HOURS_IN_MILLISECONDS * weekendMultiplier)
  const RestartInMiliseconds = futureTime - now
  const windowWidth = Math.floor(1024 + Math.random() * 100)
  const windowHeight = Math.floor(768 + Math.random() * 100)

  const tradeReportsResponse = await axios.get('http://localhost:9000/trader/reports/trade/questrade')
  const storage = JSON.stringify(tradeReportsResponse.data)

  // Local storage usage https://scrapingant.com/blog/puppeteer-local-storage
  // Launch new browser or connect to existing vision browser to save resources.
  try {
    throw new Error('Skip connecting to vision browser instance')
    browser = await puppeteer.connect({browserURL: `http://localhost:${process.env.BROWSER_DEBUGGING_PORT_VISION}`})
    isUsingVisionBrowserInstance = true
  } catch (connectError) {
    isUsingVisionBrowserInstance = false
    browser = await puppeteer.launch({headless: false, args: ['--disable-features=LocalNetworkAccessChecks'], debuggingPort: process.env.BROWSER_DEBUGGING_PORT_TRADE})
    // only permissions exposed by puppeteer will work. For unsupported permissions use Page.createCDPSession
    await browser.setPermission('*', ...[{permission: {name: 'notifications'}, state: 'granted'}])
    
  }
 
  page = await browser.newPage({type: 'window'});
  await page.setBypassCSP(true);
  // await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15');
  // https://useragents.io/explore/platforms/macosx/maker/apple-inc-b93?p=10
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36');
  await page.setViewport({width: windowWidth, height: windowHeight});
  await page.setDefaultTimeout(5 * PriceAnalysis.ONE_MINUTE_IN_MILLISECONDS); // QT website can be quite slow to render
  await page.goto('https://login.questrade.com/account/login');

  const acceptCookiesButton = await page.$('button#onetrust-accept-btn-handler')
  if (acceptCookiesButton !== null) {
    await acceptCookiesButton.click()
  }

  const pages = await browser.pages()
  await pages.at(0).close()
  // return

  const boy = atob(process.env.QT_BOY)
  const girl = atob(process.env.QT_GIRL)
  const baby = atob(process.env.QT_BABY)

  // await page.waitForResponse(
  //   response =>
  //     new RegExp(/{orinUrl}.*{specificEndpointName}/).test(response.url()) && response.status() === 200,
  // );

  // although we are not using the nameInputLabelElement it is important to wait for the html form to fully be rendered by the SPA
  const nameInputLabelElement = await page.waitForSelector('[data-qt="txtUserId"] + label[style*="opacity: 1"]')
  const nameInputElement = await page.waitForSelector('[data-qt="txtUserId"]')
  await nameInputElement.hover()
  await nameInputElement.focus()
  await nameInputElement.type(boy)
  
  const passInputElement = '[data-qt="txtPassword"]'
  await page.hover(passInputElement)
  await page.focus(passInputElement)
  await page.type(passInputElement, girl)
  
  const submitNamePassButtonElement = await page.waitForSelector('[data-qt="btnLogin"]')
  await submitNamePassButtonElement.hover()
  await Promise.all([
    page.waitForNavigation(), // must be called before the click as the documentation shows
    submitNamePassButtonElement.click(),
  ])

  // next form
  const clearanceRadioElement = await page.waitForSelector(Enums.cssSelectors.AUTHENTICATOR)
  await clearanceRadioElement.hover()
  await clearanceRadioElement.click()
  // await page.click(clearanceRadioElement)
  const submitClearanceButtonElement = '[data-qt="sendCodeBtn"]'
  await page.hover(submitClearanceButtonElement)
  await Promise.all([
    page.waitForNavigation(),
    page.click(submitClearanceButtonElement)
  ])

  // next form
  const mfaInputElement = await page.waitForSelector('[data-qt="mfaCode"]')
  await mfaInputElement.hover()
  await mfaInputElement.focus()
  const codeToInput = await generateTOTP(baby)
  await mfaInputElement.type(codeToInput)
  const submitMfaButtonElement = '[data-qt="verifyBtn"]'
  await page.hover(submitMfaButtonElement)
  await Promise.all([
    page.waitForNavigation(),
    page.click(submitMfaButtonElement)
  ])


  // setup trade
  // Do not use evaluateOnNewDocument cause every new page will have the javascript logic executed
  // await page.evaluateOnNewDocument(`${ProjectStockVision.toString()}${StockVisionTrade.toString()}`)
  await page.waitForSelector('shell-root shell-header button')
  await page.waitForSelector('investing-shell-root >>> trading-root >>> button[data-qt="nav-symbol-search-btn"]')
  await page.evaluate(`
    ${ProjectStockVision.toString()};
    ${StockVisionTrade.toString()};
    localStorage.setItem('${StockVisionTrade.constants.localStorageName}', '${storage}');
    StockVisionTrade.start();
    console.log('ida for the gyal them');
  `)

  // document.querySelector('investing-shell-root').shadowRoot.querySelector('trading-root').shadowRoot.querySelector('button[data-qt="nav-symbol-search-btn"]')

  console.log(`will restart by ${new Date(futureTime).toString()}`)

  const timeoutCallback = async () => {
    if (isUsingVisionBrowserInstance) {
      try {
        await page.close()
      } catch (pageCloseError) {
        
      }
    } else {
      await browser.close()
    }

    try {
      console.log('Closed browser session & restarting brokerage setup')
      await setupBrokerage()
    } catch (restartSetupError) {
      const errorMessage = restartSetupError.toString()
      console.log(errorMessage)
      if (retryCounter < 2 && errorMessage.includes(Enums.cssSelectors.AUTHENTICATOR)) {
        retryCounter++
        timeoutCallback()
      }
      notify('Restart failed', restartSetupError.toString())
    }
  }

  setTimeout(timeoutCallback, RestartInMiliseconds)

  return Promise.resolve(true)
}

try {
  await setupBrokerage()
  rl.question(`What do you want to do - `, async (name) => {
    console.log(`closing process now - ${name}`);
    switch(true) {
      case name.includes('.close'):
        try {
          await page.evaluate(`
            StockVisionTrade.stop()
          `)
          const profileElement = await page.waitForSelector('shell-header-profile')
          await profileElement.click()
          const logOutButtonElement = await page.waitForSelector('button[dataqt="log_out_btn"]')
          await logOutButtonElement.click()
          await page.waitForNavigation({waitUntil: 'networkidle0'})
        } catch (error) {
  
        } finally {
          await page.close()
          process.exit()
          rl.close();
        }
        break
      default:
        process.exit()
    }
  });

} catch (error) {
  notify(undefined, error.toString())
  console.log(error.toString())
}
// const n = await generateTOTP(atob(process.env.QT_BABY))
// console.log(n)

