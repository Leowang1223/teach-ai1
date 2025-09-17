const withNextIntl = require('next-intl/plugin')(
  // This is the default config file path
  './i18n.ts'
);

/** @type {import('next').NextConfig} */
const nextConfig = {}

module.exports = withNextIntl(nextConfig);
