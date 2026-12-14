import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_NAV_ITEMS } from "../src/components/admin/adminNavConfig.js";
import {
  mergeAriaDescribedBy,
  resolveAlertSemantics,
} from "../src/components/admin/ui/ariaUtils.js";

test("admin.ui - Navigation items integrity & dead route prevention", () => {
  assert.ok(Array.isArray(ADMIN_NAV_ITEMS), "ADMIN_NAV_ITEMS must be an array");
  assert.equal(ADMIN_NAV_ITEMS.length, 9);

  const expectedNav = [
    { id: "dashboard", href: "/admin", icon: "dashboard" },
    { id: "projects", href: "/admin/projects", icon: "projects" },
    { id: "categories", href: "/admin/categories", icon: "categories" },
    { id: "skills", href: "/admin/skills", icon: "skills" },
    { id: "experience", href: "/admin/experience", icon: "experience" },
    { id: "messages", href: "/admin/messages", icon: "messages" },
    { id: "media", href: "/admin/media", icon: "media" },
    { id: "profile", href: "/admin/profile", icon: "profile" },
    { id: "hero-titles", href: "/admin/hero-titles", icon: "heroTitles" },
  ];

  for (const expected of expectedNav) {
    const item = ADMIN_NAV_ITEMS.find((i) => i.id === expected.id);
    assert.ok(item, `Nav item ${expected.id} must exist`);
    assert.equal(item.available, true, `Nav item ${expected.id} must be available`);
    assert.equal(item.href, expected.href, `Nav item ${expected.id} must point to ${expected.href}`);
    assert.equal(item.icon, expected.icon, `Nav item ${expected.id} must have icon ${expected.icon}`);
    assert.equal(item.badge, undefined, `Nav item ${expected.id} badge must be undefined`);
  }
});

test("admin.ui - Route targets check", () => {
  const allowedHrefs = [
    "/admin",
    "/admin/projects",
    "/admin/categories",
    "/admin/skills",
    "/admin/experience",
    "/admin/messages",
    "/admin/media",
    "/admin/profile",
    "/admin/hero-titles",
  ];
  for (const item of ADMIN_NAV_ITEMS) {
    if (item.available) {
      assert.ok(allowedHrefs.includes(item.href), `Available route ${item.href} must be an authorized active route`);
    } else {
      assert.equal(item.href, null, `Unavailable item ${item.id} must have null href to prevent dead links`);
    }
  }
});

test("admin.ui - mergeAriaDescribedBy handles hints, errors, and deduplication", () => {
  // 1. Neither error nor hint -> undefined
  assert.equal(mergeAriaDescribedBy("slug", false, undefined), undefined);
  assert.equal(mergeAriaDescribedBy("slug", false, ""), undefined);

  // 2. Only hint -> returns hint ID
  assert.equal(mergeAriaDescribedBy("slug", false, "slug-hint"), "slug-hint");

  // 3. Only error -> returns error ID
  assert.equal(mergeAriaDescribedBy("slug", true, undefined), "slug-error");

  // 4. Both error and hint -> merges both IDs preserving order
  assert.equal(mergeAriaDescribedBy("slug", true, "slug-hint"), "slug-error slug-hint");

  // 5. Deduplication: external description already containing error ID is not duplicated
  assert.equal(
    mergeAriaDescribedBy("slug", true, "slug-error slug-hint"),
    "slug-error slug-hint"
  );

  // 6. Multiple external tokens preserved
  assert.equal(
    mergeAriaDescribedBy("title", true, "title-hint title-counter"),
    "title-error title-hint title-counter"
  );
});

test("admin.ui - resolveAlertSemantics maps severity to appropriate live regions", () => {
  // Urgent error -> role="alert", aria-live="assertive"
  const errorSemantics = resolveAlertSemantics("error");
  assert.equal(errorSemantics.role, "alert");
  assert.equal(errorSemantics.ariaLive, "assertive");

  // Informational -> role="status", aria-live="polite"
  const infoSemantics = resolveAlertSemantics("info");
  assert.equal(infoSemantics.role, "status");
  assert.equal(infoSemantics.ariaLive, "polite");

  // Success -> role="status", aria-live="polite"
  const successSemantics = resolveAlertSemantics("success");
  assert.equal(successSemantics.role, "status");
  assert.equal(successSemantics.ariaLive, "polite");

  // Warning -> role="status", aria-live="polite"
  const warningSemantics = resolveAlertSemantics("warning");
  assert.equal(warningSemantics.role, "status");
  assert.equal(warningSemantics.ariaLive, "polite");
});
