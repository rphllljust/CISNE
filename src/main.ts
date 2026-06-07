import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { getUploadsRoot } from './common/utils/uploads-root';
import type { EnvConfig } from './config/env.validation';

function normalizeCorsOrigins(rawCorsOrigin: string): string | string[] {
  const originList = rawCorsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (originList.length === 0) {
    throw new Error('CORS_ORIGIN invalida: lista de origens vazia');
  }

  return originList.length === 1 ? originList[0] : originList;
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const configService = app.get<ConfigService<EnvConfig>>(ConfigService);
  const httpAdapter = app.getHttpAdapter().getInstance();

  app.enableShutdownHooks();

  app.useLogger(app.get(Logger));
  app.use(helmet());
  if (configService.get('TRUST_PROXY', { infer: true })) {
    httpAdapter.set('trust proxy', 1);
  }

  app.useStaticAssets(getUploadsRoot(), {
    prefix: '/uploads'
  });

  app.enableCors({
    origin: normalizeCorsOrigins(configService.get('CORS_ORIGIN', { infer: true }) ?? ''),
    credentials: true
  });

  app.setGlobalPrefix(configService.get('API_PREFIX', { infer: true }) ?? 'api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      skipMissingProperties: false,
      skipUndefinedProperties: true,
      transformOptions: {
        enableImplicitConversion: true,
        excludeExtraneousValues: false
      }
    })
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('OMS API')
    .setDescription('API de Operations Management System')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  const swaggerPath = configService.get('SWAGGER_PATH', { infer: true }) ?? 'docs';
  SwaggerModule.setup(swaggerPath, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none'
    }
  });

  const port = configService.get('PORT', { infer: true }) ?? 3000;
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
