import { expect, test } from "@playwright/test";

test("archive dashboard uses isolated data and browses careers and evidence", async ({page}) => {
  const unexpected: string[] = [];
  page.on("pageerror", error=>unexpected.push(error.message));
  await page.route("**/*", route=>{
    const url = new URL(route.request().url());
    if (url.protocol.startsWith("http") && (url.origin !== "http://127.0.0.1:4173" || url.pathname.startsWith("/api/"))) {
      unexpected.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  await page.goto("/");
  const point = page.getByRole("button",{name:/2024년 이력 보기/});
  await expect(point.locator("b")).toHaveText("23");
  await page.getByRole("button",{name:"연도별", exact:true}).click();
  await expect(point.locator("b")).toHaveText("8");
  await point.click();
  await expect(page.locator(".career-context-filter")).toContainText("2024");
  await expect(page.locator(".career-row")).toHaveCount(8);
  await page.locator(".brand").click();
  await page.locator(".recent-entry").first().click();
  const panel = page.getByRole("dialog",{name:"경력 상세"});
  await expect(panel).toHaveAttribute("aria-modal","false");
  await panel.getByText("PDF 미리보기",{exact:true}).click();
  await expect(panel.locator("canvas")).toHaveAttribute("width", "1250");
  await panel.getByRole("button",{name:"다음 페이지"}).click();
  await expect(panel.locator("canvas")).toHaveAttribute("aria-label",/2페이지$/);
  await page.locator(".career-row").nth(1).click();
  await expect(panel.locator("canvas")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  const search = page.getByLabel("모든 기록 검색어");
  await search.fill("생성형 AI");
  await expect(page.locator(".header-search-popover")).toContainText("생성형 AI 활용 수업 설계");
  await search.press("Enter");
  await expect(page).toHaveURL(/#materials$/);
  expect(unexpected).toEqual([]);
});

test("desktop controls use neutral colors and the growth plot retains mint", async ({page}) => {
  await page.emulateMedia({colorScheme:"light", reducedMotion:"reduce"});
  await page.goto("/");
  const add = page.locator(".header-create");
  const current = page.locator(".tree-parent .nav-item.active");
  const marker = page.locator(".chart-point:not(.is-latest) > span").first();
  await expect(add).toHaveCSS("background-color", "rgb(32, 33, 36)");
  await expect(current).toHaveCSS("background-color", "rgb(239, 241, 244)");
  await expect(marker).toHaveCSS("border-top-color", "rgb(38, 185, 154)");
  await page.emulateMedia({colorScheme:"dark"});
  await expect(add).toHaveCSS("background-color", "rgb(222, 222, 222)");
  await expect(current).toHaveCSS("background-color", "rgb(51, 53, 56)");
  await expect(marker).toHaveCSS("border-top-color", "rgb(68, 199, 170)");
  await page.getByRole("navigation",{name:"주 메뉴"}).getByRole("button",{name:"경력 아카이브",exact:true}).click();
  const count = page.locator(".career-collections button.active > span");
  await expect(count).toHaveCSS("color", "rgb(243, 244, 246)");
  await page.emulateMedia({colorScheme:"light"});
  await expect(count).toHaveCSS("color", "rgb(32, 33, 36)");
});
