const { Builder, By, until } = require("selenium-webdriver");

const BASE_URL = "http://localhost:3000";
const TEST_EMAIL = "test@example.com";     // те же данные, с которыми у тебя уже логин проходил
const TEST_PASSWORD = "testpassword";

(async function uiTests() {
  const driver = await new Builder().forBrowser("chrome").build();

  try {
    // Открываем корень, где сразу рендерится LoginPage
    await driver.get(BASE_URL);

    await driver.wait(
      until.elementLocated(By.css('input[name="email"]')),
      15000
    );

    const emailInput = await driver.findElement(By.css('input[name="email"]'));
    const passwordInput = await driver.findElement(
      By.css('input[name="password"]')
    );
    const submitButton = await driver.findElement(
      By.css('button[type="submit"]')
    );

    await emailInput.clear();
    await emailInput.sendKeys(TEST_EMAIL);
    await passwordInput.clear();
    await passwordInput.sendKeys(TEST_PASSWORD);
    await submitButton.click();

    await driver.wait(until.urlContains("/dashboard"), 15000);
    console.log("✔ Логін пройшов успішно");

    await driver.wait(
      until.elementLocated(By.css(".calendar")),
      10000
    );

    const dayCell = await driver.findElement(
      By.xpath("//*[contains(@class,'calendar')]//*[text()='15']")
    );
    await dayCell.click();

    await driver.wait(
      until.elementLocated(
        By.css(".event-popup input[name='title']")
      ),
      10000
    );

    const titleInput = await driver.findElement(
      By.css(".event-popup input[name='title']")
    );
    const descriptionTextarea = await driver.findElement(
      By.css(".event-popup textarea[name='description']")
    );
    const saveButton = await driver.findElement(
      By.css(".event-popup__save")
    );

    const eventTitle = "Selenium UI тест";

    await titleInput.clear();
    await titleInput.sendKeys(eventTitle);
    await descriptionTextarea.clear();
    await descriptionTextarea.sendKeys(
      "Подія створена автоматичним UI-тестом"
    );
    await saveButton.click();

    await driver.wait(
      until.elementLocated(
        By.xpath(
          "//*[contains(@class,'calendar')]//*[contains(text(),'Selenium UI тест')]"
        )
      ),
      10000
    );

    console.log("✔ Подія успішно створена і відображається в календарі");
  } catch (err) {
    console.error("❌ ПОМИЛКА:", err);
  } finally {
    await driver.quit();
  }
})();
