const { Builder, By, until } = require("selenium-webdriver")
const assert = require("assert")

const BASE_URL = "http://localhost:3000" // або інший URL твого фронтенду

// ПЛЕЙСХОЛДЕРИ: адаптуй під реальні селектори/тексти в своєму інтерфейсі
const SELECTORS = {
  loginEmail: 'input[name="email"]',
  loginPassword: 'input[name="password"]',
  loginButton: 'button[type="submit"]',

  // елемент, який гарантовано є на головній сторінці календаря після логіну
  calendarRoot: '[data-testid="calendar-root"]',

  // кнопка "додати подію"
  addEventButton: '[data-testid="add-event-button"]',

  eventTitleInput: 'input[name="title"]',
  eventDateInput: 'input[name="date"]',
  eventTimeInput: 'input[name="time"]',
  eventSaveButton: '[data-testid="save-event-button"]',

  // елемент події у стрічці календаря (наприклад, по тексту заголовка)
  eventItem: '.calendar-event-item'
}

const TEST_USER = {
  email: "test@example.com",
  password: "TestPassword123"
}

const TEST_EVENT = {
  title: "Selenium Test Event",
  date: "2025-01-01",
  time: "10:00"
}

async function testLogin(driver) {
  await driver.get(`${BASE_URL}/login`)

  const emailInput = await driver.wait(
    until.elementLocated(By.css(SELECTORS.loginEmail)),
    5000
  )
  const passwordInput = await driver.findElement(By.css(SELECTORS.loginPassword))
  const loginButton = await driver.findElement(By.css(SELECTORS.loginButton))

  await emailInput.clear()
  await emailInput.sendKeys(TEST_USER.email)

  await passwordInput.clear()
  await passwordInput.sendKeys(TEST_USER.password)

  await loginButton.click()

  const calendarRoot = await driver.wait(
    until.elementLocated(By.css(SELECTORS.calendarRoot)),
    10000
  )

  const isDisplayed = await calendarRoot.isDisplayed()
  assert.strictEqual(
    isDisplayed,
    true,
    "Після логіну не відображається головний інтерфейс календаря"
  )

  console.log("✔ Тест авторизації пройдено успішно")
}

async function testCreateEvent(driver) {
  const addEventButton = await driver.wait(
    until.elementLocated(By.css(SELECTORS.addEventButton)),
    5000
  )
  await addEventButton.click()

  const titleInput = await driver.wait(
    until.elementLocated(By.css(SELECTORS.eventTitleInput)),
    5000
  )
  const dateInput = await driver.findElement(By.css(SELECTORS.eventDateInput))
  const timeInput = await driver.findElement(By.css(SELECTORS.eventTimeInput))
  const saveButton = await driver.findElement(By.css(SELECTORS.eventSaveButton))

  await titleInput.clear()
  await titleInput.sendKeys(TEST_EVENT.title)

  await dateInput.clear()
  await dateInput.sendKeys(TEST_EVENT.date)

  await timeInput.clear()
  await timeInput.sendKeys(TEST_EVENT.time)

  await saveButton.click()

  await driver.sleep(1000)

  const events = await driver.findElements(By.css(SELECTORS.eventItem))
  const texts = await Promise.all(events.map(e => e.getText()))

  const hasTestEvent = texts.some(t => t.includes(TEST_EVENT.title))

  assert.strictEqual(
    hasTestEvent,
    true,
    "Створена подія не відображається в інтерфейсі календаря"
  )

  console.log("✔ Тест створення події пройдено успішно")
}

;(async function run() {
  const driver = await new Builder().forBrowser("chrome").build()

  try {
    await testLogin(driver)
    await testCreateEvent(driver)
  } catch (error) {
    console.error("❌ Помилка під час виконання Selenium-тестів:", error)
  } finally {
    await driver.quit()
  }
})()
