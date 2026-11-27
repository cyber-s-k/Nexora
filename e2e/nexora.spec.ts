import { test, expect } from "@playwright/test";

test.describe("NEXORA Full E2E User Journey", () => {
  const uniqueEmail = `founder.${Date.now()}@nexora.app`;
  const initialPassword = "NexoraPassword123!";
  const updatedPassword = "NexoraUpdatedPassword999!";

  test("1. Public Landing Page, Registration, Dashboard, Projects/Kanban, Notes, Calendar, Files, AI, Analytics, Settings & Password Recovery", async ({
    page,
  }) => {
    // 1. Visit Landing page
    await page.goto("/");
    await expect(page.locator("text=NEXORA").first()).toBeVisible();
    await expect(page.locator("text=Возможности").first()).toBeVisible();

    // 2. Navigate to Register
    await page.goto("/register");
    await page.fill('input[placeholder="Александр Волков"]', "Тимур Архитектор");
    await page.fill('input[placeholder="founder@nexora.app"]', uniqueEmail);
    await page.fill('input[placeholder="Минимум 8 символов"]', initialPassword);
    await page.click('button[type="submit"]');

    // 3. Verify redirect to Dashboard & starter data
    await page.waitForURL("**/dashboard", { timeout: 15000 });
    await expect(page.locator("h1")).toContainText("Тимур Архитектор");

    // 4. Reload page to verify persistent session & database data
    await page.reload();
    await expect(page.locator("h1")).toContainText("Тимур Архитектор");

    // 5. Projects & Kanban Board
    await page.goto("/projects");
    await expect(page.locator("h1")).toContainText("Управление проектами");
    await page.click("text=Новая задача");
    await page.fill(
      'input[placeholder="Например: Интегрировать платежный шлюз"]',
      "E2E Проверенная Задача"
    );
    await page.click("text=Сохранить задачу");
    await expect(page.locator("text=E2E Проверенная Задача")).toBeVisible();

    // 6. Smart Notes
    await page.goto("/notes");
    await expect(page.locator("h1")).toContainText("Умные заметки");
    await page.click("text=Создать заметку");
    await expect(page.locator("text=Автосохранено")).toBeVisible();

    // 7. Interactive Calendar
    await page.goto("/calendar");
    await expect(page.locator("h1")).toContainText("Интерактивный календарь");
    await page.click("text=Неделя");
    await page.click("text=День");
    await page.click("text=Месяц");

    // 8. File Manager
    await page.goto("/files");
    await expect(page.locator("h1")).toContainText("Файловый менеджер");

    // 9. AI Studio (verifies clear message when GEMINI_API_KEY is not set)
    await page.goto("/ai");
    await expect(page.locator("h1")).toContainText("NEXORA AI Studio");
    await page.fill(
      'textarea[placeholder*="Напишите запрос для AI"]',
      "Проверь статус системы"
    );
    await page.click('button[type="submit"]');
    await expect(page.locator("text=GEMINI_API_KEY").first()).toBeVisible();

    // 10. Analytics
    await page.goto("/analytics");
    await expect(page.locator("h1")).toContainText("Центр аналитики");
    await expect(page.locator("text=Выполненные задачи")).toBeVisible();

    // 11. Settings (Language & Profile update)
    await page.goto("/settings");
    await expect(page.locator("h1")).toContainText("Настройки платформы");

    // 12. Logout & Password Recovery Flow
    await page.click("text=Выйти");
    await page.waitForURL("**/login");

    await page.goto("/forgot-password");
    await page.fill('input[placeholder="architect@nexora.app"]', uniqueEmail);
    await page.click('button[type="submit"]');

    const resetLink = page.locator("a", {
      hasText: "Перейти по одноразовой ссылке сброса пароля",
    });
    await expect(resetLink).toBeVisible();
    await resetLink.click();

    await page.waitForURL("**/reset-password**");
    const passInputs = page.locator('input[type="password"]');
    await passInputs.nth(0).fill(updatedPassword);
    await passInputs.nth(1).fill(updatedPassword);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/login", { timeout: 10000 });
    await page.fill('input[placeholder="architect@nexora.app"]', uniqueEmail);
    await page.fill('input[placeholder="••••••••"]', updatedPassword);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/dashboard");
    await expect(page.locator("h1")).toContainText("Тимур Архитектор");
  });
});
