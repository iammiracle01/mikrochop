import { Logger }           from '@nestjs/common';
import { NestFactory }      from '@nestjs/core';
import { ConfigService }    from '@nestjs/config';
import { AppModule }        from './app/app.module';
import {
  FastifyAdapter,
  NestFastifyApplication,
}                           from '@nestjs/platform-fastify';
import { FastifyInstance }  from 'fastify';
import { FastifyIoAdapter } from './app/realtime/fastify-io.adapter';

import cookie   from '@fastify/cookie';
import compress from '@fastify/compress';
import cors     from '@fastify/cors';
import helmet   from '@fastify/helmet';

import { setupSwagger }       from './swagger/swagger.setup';
import { LoggingInterceptor } from './logger/logger.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // bodyLimit raised so base64 image uploads (the gateway media proxy) fit —
    // a 5MB image is ~6.7MB base64; 15MB leaves comfortable headroom.
    new FastifyAdapter({ logger: false, bodyLimit: 15 * 1024 * 1024 }),
    // rawBody is needed to verify the Paystack webhook HMAC signature.
    { rawBody: true },
  );

  const config  = app.get(ConfigService);
  const fastify = app.getHttpAdapter().getInstance() as FastifyInstance;

  // Socket.IO for realtime order events (Kitchen Display / POS).
  // Fastify-aware adapter — the stock IoAdapter hands engine.io the Fastify
  // instance instead of the raw Node server and crashes at startup.
  app.useWebSocketAdapter(new FastifyIoAdapter(app));

  // ── Cookies ──────────────────────────────────────────────────────────────
  // Register only if not already registered — prevents duplicate cookie headers
  if (!fastify.hasPlugin('@fastify/cookie')) {
    await fastify.register(cookie);
  }

  // ── CORS ─────────────────────────────────────────────────────────────────
  const corsOriginsEnv = config.get<string>('CORS_ORIGINS');
  const allowedOrigins = corsOriginsEnv
    ? corsOriginsEnv.split(',').map((o) => o.trim())
    : [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002',
        'http://localhost:4000',
      ];

  await fastify.register(cors, {
    origin: (origin, callback) => {
      if (!origin) { callback(null, true); return; }
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`), false);
      }
    },
    credentials: true,  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-App-Client'],
  exposedHeaders: ['Set-Cookie'],
  preflight: true,
  strictPreflight: false,
});

  // ── Compression ──────────────────────────────────────────────────────────
  await fastify.register(compress, { global: true, encodings: ['gzip', 'deflate'] });

  // ── Security headers ─────────────────────────────────────────────────────
  await fastify.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc:  ["'self'"],
        scriptSrc:   ["'self'", "'unsafe-inline'"],   // needed for Swagger UI
        styleSrc:    ["'self'", "'unsafe-inline'"],   // needed for Swagger UI
        imgSrc:      ["'self'", 'data:', 'https:'],
        connectSrc:  ["'self'", 'ws:', 'wss:'],       // needed for Socket.IO
        fontSrc:     ["'self'"],
        objectSrc:   ["'none'"],
        frameSrc:    ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false,   // keep false — Swagger loads cross-origin assets
  });

  // ── App ──────────────────────────────────────────────────────────────────
  app.setGlobalPrefix('api');
  setupSwagger(app);
  app.useGlobalInterceptors(new LoggingInterceptor());

  const port = config.get<number>('PORT') ?? 4000;
  await app.listen(port, '0.0.0.0');

  Logger.log(`🚀 Gateway running: http://localhost:${port}/api`);
  Logger.log(`📚 Docs: http://localhost:${port}/docs`);
  Logger.log(`🔒 CORS origins: ${allowedOrigins.join(', ')}`);
}

bootstrap();