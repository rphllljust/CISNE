import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';

import { AuthThrottlerGuard } from './common/guards/auth-throttler.guard';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RequestLoggingInterceptor } from './common/interceptors/request-logging.interceptor';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AssetsModule } from './modules/assets/assets.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { ClientsModule } from './modules/clients/clients.module';
import { ContractsModule } from './modules/contracts/contracts.module';
import { CostsModule } from './modules/costs/costs.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DispatchModule } from './modules/dispatch/dispatch.module';
import { DocumentAutomationModule } from './modules/document-automation/document-automation.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { GlossModule } from './modules/gloss/gloss.module';
import { HealthModule } from './modules/health/health.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { ItsmModule } from './modules/itsm/itsm.module';
import { KnowledgeBaseModule } from './modules/knowledge-base/knowledge-base.module';
import { MeasurementsModule } from './modules/measurements/measurements.module';
import { NfseModule } from './modules/nfse/nfse.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OperationsToolsModule } from './modules/operations-tools/operations-tools.module';
import { PortalModule } from './modules/portal/portal.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SchedulesModule } from './modules/schedules/schedules.module';
import { ServiceOrdersModule } from './modules/service-orders/service-orders.module';
import { SettingsModule } from './modules/settings/settings.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { UsersModule } from './modules/users/users.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      ignoreEnvFile: process.env.NODE_ENV === 'test' || process.env.TEST_MODE === 'true',
      envFilePath: ['.env']
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        pinoHttp: {
          level: configService.get<string>('LOG_LEVEL') ?? 'info',
          transport:
            configService.get<string>('NODE_ENV') === 'production'
              ? undefined
              : {
                  target: 'pino-pretty',
                  options: {
                    singleLine: true,
                    colorize: true,
                    ignore: 'pid,hostname'
                  }
                },
          customProps: () => ({
            context: 'http'
          })
        }
      })
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60,
        limit: 120
      }
    ]),
    PrismaModule,
    HealthModule,
    AuditModule,
    AuthModule,
    UsersModule,
    ClientsModule,
    AssetsModule,
    SuppliersModule,
    VehiclesModule,
    DriversModule,
    CostsModule,
    ContractsModule,
    GlossModule,
    MeasurementsModule,
    ServiceOrdersModule,
    DispatchModule,
    InvoicesModule,
    DashboardModule,
    ReportsModule,
    SettingsModule,
    SchedulesModule,
    NotificationsModule,
    OperationsToolsModule,
    KnowledgeBaseModule,
    ItsmModule,
    WebhooksModule,
    PortalModule,
    DocumentAutomationModule,
    NfseModule,
    BillingModule
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AuthThrottlerGuard
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggingInterceptor
    }
  ]
})
export class AppModule {}
