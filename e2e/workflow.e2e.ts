// STUBBED test: the analysis response is faked, so this checks the screens, not the real AI.
import { expect, test, type Page } from "@playwright/test";

const REQUEST = "Hi, I need a modern website for my bakery quickly. It should have online ordering.";
const LABEL = "Edited by you - not confirmed by the client";

function finding(sourceId: string, id: string, decisionKey: string, topic: string, category: string,
  status: string, description: string, quote: string, entityKey?: string) {
  const start = REQUEST.indexOf(quote);
  return {
    id, topic, decisionKey, entityKey, category, status, qualifier: "requested", description,
    evidenceRefs: [{ sourceId, quote }],
    evidence: [{ sourceId, quote, start, end: start + quote.length }],
    notes: [], origin: "extracted",
  };
}

async function stubAnalysis(page: Page) {
  await page.route("**/api/analyse", async (route) => {
    const sourceId = route.request().postDataJSON().source.id;
    const result = {
      mode: "ai",
      rejected: [],
      findings: [
        finding(sourceId, "t1", "project.purpose", "project", "deliverable", "confirmed", "Website for a bakery", "website for my bakery"),
        finding(sourceId, "t2", "features.list", "features", "feature", "confirmed", "Online ordering", "online ordering", "online-ordering"),
        finding(sourceId, "t3", "timeline.launchDate", "timeline", "date", "unclear", "Wanted 'quickly'", "quickly"),
      ],
    };
    await route.fulfill({ json: { ok: true, result } });
  });
}

async function createDraft(page: Page) {
  await stubAnalysis(page);
  await page.goto("/");
  await page.locator("#request").fill(REQUEST);
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page.getByRole("status").first()).toContainText("Draft ready");
}

test("paste, review, edit and copy", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await createDraft(page);

  await expect(page.getByRole("heading", { name: "Original request" })).toBeVisible();
  await expect(page.getByText(REQUEST).first()).toBeVisible();

  await page.getByRole("button", { name: "Edit: Online ordering" }).first().click();
  await page.getByLabel("Edit line").fill("Online ordering with card payment");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(LABEL).first()).toBeVisible();

  await page.getByRole("button", { name: "Copy brief" }).click();
  await expect(page.getByText("Brief copied.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(`Online ordering with card payment [${LABEL}]`);
  expect(copied).toContain("To be confirmed");
});

test("shows the text to copy by hand when copying is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("blocked")) } });
  });
  await createDraft(page);

  await page.getByRole("button", { name: "Copy brief" }).click();
  await expect(page.getByText("Copying was blocked")).toBeVisible();
  await expect(page.getByLabel("Text to copy")).toContainText("Website for a bakery");
});
