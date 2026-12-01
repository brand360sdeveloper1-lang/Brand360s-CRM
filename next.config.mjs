/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/api/invoices/**": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./public/**/*",
    ],
    "/api/receipts/**": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./public/**/*",
    ],
    "/invoices": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./public/**/*",
    ],
    "/clients/**": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./public/**/*",
    ],
    "/payments": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./public/**/*",
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
