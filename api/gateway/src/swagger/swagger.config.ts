// swagger.config.ts
import { DocumentBuilder, SwaggerCustomOptions } from '@nestjs/swagger';

// ── Basic Swagger Config ─────────────────────────────
export const buildSwaggerConfig = () =>
  new DocumentBuilder()
    .setTitle('MikroChop API')
    .setDescription('API documentation for MikroChop services')
    .setVersion('1.0.0')

    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'refresh-token',
    )
    .addCookieAuth('refresh_token', {
      type: 'apiKey',
      in:   'cookie',
      name: 'refresh_token',
    })
    .build();

export const swaggerCustomOptions: SwaggerCustomOptions = {
  swaggerOptions: {
    persistAuthorization:     true,
    displayRequestDuration:   true,
    filter:                   true,
    tryItOutEnabled:          true,
    docExpansion:             'none',
    defaultModelsExpandDepth: 1,
    tagsSorter:               'alpha',
    operationsSorter:         'alpha',
  },

  customSiteTitle: 'MikroChop Docs',
};