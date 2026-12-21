import { INestApplication } from '@nestjs/common';
import { SwaggerModule }    from '@nestjs/swagger';
import { buildSwaggerConfig, swaggerCustomOptions } from './swagger.config';
import * as fs   from 'fs';
import * as path from 'path';

export function setupSwagger(app: INestApplication): void {
  const config   = buildSwaggerConfig();
  const document = SwaggerModule.createDocument(app, config);

  const outputPath = path.resolve(process.cwd(), 'swagger.json');
  fs.writeFileSync(outputPath, JSON.stringify(document, null, 2), 'utf8');

  SwaggerModule.setup('docs', app, document, {
    ...swaggerCustomOptions,
    jsonDocumentUrl: 'docs/json',   
    yamlDocumentUrl: 'docs/yaml',   
  });
}