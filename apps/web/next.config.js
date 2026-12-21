//@ts-check

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { composePlugins, withNx } = require('@nx/next');


/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  nx: {},
  images: {
    remotePatterns: [
      // Allow all HTTPS image sources — product/store images can come from
      // ImageKit, S3, Cloudinary, or whatever the tenant configured.
      {
        protocol: "https",
        hostname: "**",
      },
      // Allow HTTP for local dev (e.g. localhost file previews)
      {
        protocol: "http",
        hostname: "localhost",
      },
    ],
  },
};

const plugins = [
  // Add more Next.js plugins to this list if needed.
  withNx,
];

module.exports = composePlugins(...plugins)(nextConfig);

