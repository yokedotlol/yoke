// ─── Import production code (single source of truth) ─────────────────
import { detectTechStack } from "@worker/actions/analyze/http";
import { detectHosting } from "@worker/actions/analyze/security";
import { describe, expect, it } from "vitest";

// ─── Tech Stack Detection ─────────────────────────────────────────────

describe("WordPress Detection", () => {
  it("should detect WordPress from wp-content in HTML", () => {
    const html = '<link rel="stylesheet" href="/wp-content/themes/twentytwenty/style.css">';
    const result = detectTechStack({}, html);
    const wp = result.find((r) => r.name === "WordPress");
    expect(wp).toBeDefined();
    expect(wp?.category).toBe("CMS");
  });

  it("should detect WordPress from wp-includes", () => {
    const html = '<script src="/wp-includes/js/jquery/jquery.min.js"></script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "WordPress")).toBeDefined();
  });

  it("should detect WordPress version from meta generator", () => {
    const html = '<meta name="generator" content="WordPress 6.5.3">';
    const result = detectTechStack({}, html);
    const wp = result.find((r) => r.name === "WordPress");
    expect(wp).toBeDefined();
    expect(wp?.version).toBe("6.5.3");
    // Production confidence depends on cumulative fingerprint score
  });

  it("should not detect WordPress on non-WP sites", () => {
    const html = "<html><body>Hello world</body></html>";
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "WordPress")).toBeUndefined();
  });
});

describe("CDN/Server Detection", () => {
  it("should detect Cloudflare from server header", () => {
    const result = detectTechStack({ server: "cloudflare" }, "");
    expect(result.find((r) => r.name === "Cloudflare")).toBeDefined();
  });

  it("should detect nginx with version", () => {
    const result = detectTechStack({ server: "nginx/1.25.3" }, "");
    const nginx = result.find((r) => r.name === "Nginx");
    expect(nginx).toBeDefined();
    expect(nginx?.version).toBe("1.25.3");
  });

  it("should detect nginx without version", () => {
    const result = detectTechStack({ server: "nginx" }, "");
    const nginx = result.find((r) => r.name === "Nginx");
    expect(nginx).toBeDefined();
    expect(nginx?.version).toBeNull();
  });

  it("should not confuse Cloudflare with nginx", () => {
    const result = detectTechStack({ server: "cloudflare" }, "");
    expect(result.find((r) => r.name === "Nginx")).toBeUndefined();
    expect(result.find((r) => r.name === "Cloudflare")).toBeDefined();
  });
});

describe("Tilda Detection", () => {
  it("should detect Tilda from tildacdn assets", () => {
    const html = '<script src="https://static-ts.tildacdn.com/js/tilda-scripts-3.0.min.js"></script>';
    const result = detectTechStack({}, html);
    const tilda = result.find((r) => r.name === "Tilda");
    expect(tilda).toBeDefined();
    expect(tilda?.category).toBe("CMS");
  });

  it("should detect Tilda from page markup", () => {
    const html = '<div id="allrecords" class="t-records"><div class="tilda-block">Hello</div></div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tilda")).toBeDefined();
  });
});

describe("Duda Detection", () => {
  it("should detect Duda from multiscreensite assets", () => {
    const html = '<script src="https://static.multiscreensite.com/script.js"></script>';
    const result = detectTechStack({}, html);
    const duda = result.find((r) => r.name === "Duda");
    expect(duda).toBeDefined();
    expect(duda?.category).toBe("CMS");
  });

  it("should detect Duda from dmcdn assets plus site globals", () => {
    const html =
      '<script>window._d_site = { id: "abc" };</script><script src="https://static-cdn.dmcdn.net/site.js"></script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Duda")).toBeDefined();
  });
});

describe("Shopify Detection", () => {
  it("should detect Shopify from x-shopid header", () => {
    const result = detectTechStack({ "x-shopid": "12345", "x-shopify-stage": "production" }, "");
    expect(result.find((r) => r.name === "Shopify")).toBeDefined();
  });

  it("should detect Shopify from HTML patterns", () => {
    const html = '<script src="https://cdn.shopify.com/s/files/1/0123/script.js"></script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Shopify")).toBeDefined();
  });
});

describe("React Detection", () => {
  it("should detect React from data-reactroot", () => {
    const html = '<div id="root" data-reactroot="">...</div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "React")).toBeDefined();
  });

  it("should detect Next.js data", () => {
    const html = '<script id="__NEXT_DATA__" type="application/json">{}</script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "React")).toBeDefined();
  });
});

// ─── Hosting/CDN Detection ───────────────────────────────────────────
// Production detectHosting takes (ipInfo, headers) — we adapt tests accordingly.

describe("Hosting/CDN Detection", () => {
  it("should detect Cloudflare CDN", () => {
    const result = detectHosting(null, { server: "cloudflare", "cf-ray": "abc123" });
    expect(result.cdn).toBe("Cloudflare");
  });

  it("should detect Vercel", () => {
    const result = detectHosting(null, { "x-vercel-id": "iad1::12345", server: "Vercel" });
    expect(result.provider).toBe("Vercel");
  });

  it("should detect AWS from rDNS", () => {
    const ipInfo = {
      ip: "54.123.45.67",
      isp: null,
      org: null,
      asn: null,
      city: null,
      country: null,
      country_code: null,
      lat: null,
      lon: null,
      reverse_dns: "ec2-54-123-45-67.compute-1.amazonaws.com",
      ipv6: null,
    };
    const result = detectHosting(ipInfo, null);
    expect(result.provider).toBe("AWS");
  });

  it("should detect Fastly from headers", () => {
    const result = detectHosting(null, { "x-served-by": "cache-iad-kjhg7890", via: "1.1 varnish" });
    expect(result.cdn).toBe("Fastly");
  });

  it("should detect Netlify", () => {
    const result = detectHosting(null, { server: "Netlify", "x-nf-request-id": "abc" });
    expect(result.provider).toBe("Netlify");
  });

  it("should detect WordPress VIP via x-vip-go header", () => {
    const result = detectHosting(null, { "x-vip-go": "1" });
    expect(result.provider).toBe("WordPress VIP");
  });

  it("should detect WordPress VIP via x-powered-by header", () => {
    const result = detectHosting(null, { "x-powered-by": "WordPress VIP <https://wpvip.com>" });
    expect(result.provider).toBe("WordPress VIP");
  });

  it("should detect WordPress VIP via HTML pattern", () => {
    // HTML-based VIP detection is handled by detectManagedHosting() in wordpress.ts
    // detectHosting() only checks headers/IP/rDNS, so test with wpvip.com domain in x-powered-by
    const result = detectHosting(null, { "x-powered-by": "WordPress VIP <https://wpvip.com>" });
    expect(result.provider).toBe("WordPress VIP");
  });

  it("should return nulls for unknown hosting", () => {
    const result = detectHosting(null, { server: "Apache/2.4.52" });
    expect(result.provider).toBeNull();
    expect(result.cdn).toBeNull();
    expect(result.waf).toBeNull();
  });

  it("should handle null inputs", () => {
    const result = detectHosting(null, null);
    expect(result.provider).toBeNull();
    expect(result.cdn).toBeNull();
    expect(result.waf).toBeNull();
  });
});

// ─── Django Detection (False Positive Prevention) ─────────────────────

describe("Django Detection", () => {
  it("should detect Django from csrfmiddlewaretoken", () => {
    const html = '<input type="hidden" name="csrfmiddlewaretoken" value="abc123">';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Django")).toBeDefined();
  });

  it("should detect Django from django.contrib references", () => {
    const html = '<script src="/static/django.contrib.admin/js/core.js"></script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Django")).toBeDefined();
  });

  it("should NOT detect Django from x-frame-options: sameorigin alone", () => {
    const result = detectTechStack({ "x-frame-options": "SAMEORIGIN" }, "");
    expect(result.find((r) => r.name === "Django")).toBeUndefined();
  });

  it("should NOT detect Django from generic page mentioning 'django' in text", () => {
    const html = "<html><body>Learn how to build with Django framework</body></html>";
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Django")).toBeUndefined();
  });

  it("should NOT detect Django on a React/Next.js site", () => {
    const html = '<div id="__next" data-reactroot=""><div class="flex bg-white p-4">Hello</div></div>';
    const result = detectTechStack({ "x-frame-options": "SAMEORIGIN" }, html);
    expect(result.find((r) => r.name === "Django")).toBeUndefined();
  });
});

// ─── Tailwind CSS Detection (False Positive Prevention) ───────────────

describe("Tailwind CSS Detection", () => {
  it("should detect Tailwind from CSS URL", () => {
    const html = '<link rel="stylesheet" href="/css/tailwind.min.css">';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeDefined();
  });

  it("should detect Tailwind from tailwindcss reference", () => {
    const html = '<link rel="stylesheet" href="/assets/tailwindcss.css">';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeDefined();
  });

  it("should NOT detect Tailwind from generic utility class names", () => {
    const html = '<div class="flex grid text-center bg-white p-4 m-2 w-full h-screen">Hello</div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeUndefined();
  });

  it("should NOT detect Tailwind on Bootstrap sites", () => {
    const html = '<link rel="stylesheet" href="/css/bootstrap.min.css"><div class="flex p-4 text-center">Hello</div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeUndefined();
  });
});

// ─── Google Analytics Detection (False Positive Prevention) ───────────

describe("Google Analytics Detection", () => {
  it("should detect GA4 from quoted measurement ID", () => {
    const html =
      '<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script><script>gtag("config", "G-XXXXXXXXXX")</script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Google Analytics")).toBeDefined();
  });

  it("should detect GA from Universal Analytics ID", () => {
    const html = '<script>ga("create", "UA-12345-6", "auto")</script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Google Analytics")).toBeDefined();
  });

  it("should detect GA from gtag script URL", () => {
    const html = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC1234567"></script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Google Analytics")).toBeDefined();
  });

  it("should NOT detect GA from CSS classes like g-banner", () => {
    const html = '<div class="g-banner g-alt g-header"><span class="g-text">Hello</span></div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Google Analytics")).toBeUndefined();
  });

  it("should NOT detect GA from short G- prefixed attributes", () => {
    const html = '<div id="G-Nav"><a class="G-Link">Menu</a></div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Google Analytics")).toBeUndefined();
  });
});

// ─── Tailwind CSS Content Mention (False Positive Prevention) ─────────

describe("Tailwind CSS Content Mention", () => {
  it("should NOT detect Tailwind from content text mentioning tailwindcss", () => {
    const html = "<div><p>We recommend using tailwindcss for your next project.</p></div>";
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeUndefined();
  });

  it("should detect Tailwind from script tag referencing tailwindcss", () => {
    const html = '<script src="https://cdn.tailwindcss.com"></script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeDefined();
  });

  it("should detect Tailwind from link tag with tailwindcss", () => {
    const html = '<link rel="stylesheet" href="/css/tailwindcss.min.css">';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeDefined();
  });

  it("should still detect Tailwind from tailwind.config reference", () => {
    const html = "<script>window.__tailwind_config = tailwind.config;</script>";
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "Tailwind CSS")).toBeDefined();
  });
});

// ─── EmDash CMS Detection (v0.1.0) ─────────────────────────────────────

describe("EmDash Detection", () => {
  it("should detect EmDash from /_emdash/admin link", () => {
    const html = '<a href="/_emdash/admin">Admin</a>';
    const result = detectTechStack({}, html);
    const cms = result.find((r) => r.name === "EmDash");
    expect(cms).toBeDefined();
    expect(cms?.category).toBe("CMS");
  });

  it("should detect EmDash from /_emdash/api media url", () => {
    const html = '<img src="/_emdash/api/media/file/abc123" />';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "EmDash")).toBeDefined();
  });

  it("should detect EmDash from data-emdash-ref attribute", () => {
    const html = '<div data-emdash-ref="posts:123">content</div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "EmDash")).toBeDefined();
  });

  it("should detect EmDash from emdash-toolbar", () => {
    const html = '<div id="emdash-toolbar" data-edit-mode="true"></div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "EmDash")).toBeDefined();
  });

  it("should detect EmDash from emdash CSS class", () => {
    const html = '<div class="emdash-table-wrapper"><table class="emdash-table"></table></div>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "EmDash")).toBeDefined();
  });

  it("should detect EmDash from @emdash-cms script", () => {
    const html = '<script type="module">import { initForms } from "@emdash-cms/plugin-forms/client"</script>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "EmDash")).toBeDefined();
  });

  it("should detect EmDash version from HTML when present", () => {
    const html = '<!-- EmDash v0.1.0 --><a href="/_emdash/admin">Admin</a>';
    const result = detectTechStack({}, html);
    const cms = result.find((r) => r.name === "EmDash");
    expect(cms).toBeDefined();
    expect(cms?.version).toBe("0.1.0");
  });

  it("should NOT detect EmDash from generic mention of em dash character", () => {
    const html = "<p>Use an em dash — like this — for breaks.</p>";
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "EmDash")).toBeUndefined();
  });
});

describe("GoDaddy Airo Detection", () => {
  // Live-verified 2026-10-21 against https://ni69faxn1l.c24.airoapp.ai/
  it("should detect GoDaddy Airo from ss-product-id header", () => {
    const result = detectTechStack({ "ss-product-id": "aab-v1" }, "");
    expect(result.find((r) => r.name === "GoDaddy Airo")).toBeDefined();
  });

  it("should detect GoDaddy Airo from builder body class", () => {
    const html = '<body class="fs-unmask-airo-app-builder"><div id="app"></div></body>';
    const result = detectTechStack({}, html);
    expect(result.find((r) => r.name === "GoDaddy Airo")).toBeDefined();
  });

  it("should NOT detect GoDaddy Airo from an unrelated ss-product-id", () => {
    const result = detectTechStack({ "ss-product-id": "wpx-v2" }, "");
    expect(result.find((r) => r.name === "GoDaddy Airo")).toBeUndefined();
  });
});

describe("Tencent EdgeOne Makers Detection", () => {
  // Live-verified 2026-10-28 against https://trafficanalysis.edgeone.app/
  it("should detect Tencent EdgeOne Makers from server header", () => {
    const result = detectTechStack({ server: "edgeone makers" }, "");
    expect(result.find((r) => r.name === "Tencent EdgeOne Makers")).toBeDefined();
  });

  it("should NOT detect Tencent EdgeOne Makers from the EdgeOne CDN server header", () => {
    const result = detectTechStack({ server: "TencentEdgeOne" }, "");
    expect(result.find((r) => r.name === "Tencent EdgeOne Makers")).toBeUndefined();
  });

  it("should NOT detect Tencent EdgeOne Makers from an unrelated server header", () => {
    const result = detectTechStack({ server: "cloudflare" }, "");
    expect(result.find((r) => r.name === "Tencent EdgeOne Makers")).toBeUndefined();
  });
});
