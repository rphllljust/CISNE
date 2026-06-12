import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';

import { AppShellLayout } from './app-shell-layout';
import { ProtectedRoute } from './protected-route';
import { PublicOnlyRoute } from './public-only-route';

import { appRoutes } from '@/shared/constants/routes';
import { ErrorBoundary } from '@/shared/ui/error-boundary';
import { PageLoader } from '@/shared/ui/page-loader';

const InvoicesListPage = lazy(() => import('@/pages/invoices/list/invoices-list.page').then((m) => ({ default: m.InvoicesListPage })));
const InvoiceDetailPage = lazy(() => import('@/pages/invoices/detail/invoice-detail.page').then((m) => ({ default: m.InvoiceDetailPage })));
const EmitInvoicePage = lazy(() => import('@/pages/invoices/emit/emit-invoice.page').then((m) => ({ default: m.EmitInvoicePage })));
const InvoicePrintPage = lazy(() => import('@/pages/invoices/print/invoice-print.page').then((m) => ({ default: m.InvoicePrintPage })));
const AssetsListPage = lazy(() => import('@/pages/assets/list/assets-list.page').then((m) => ({ default: m.AssetsListPage })));
const AssetNewPage = lazy(() => import('@/pages/assets/new/asset-new.page').then((m) => ({ default: m.AssetNewPage })));
const AssetDetailPage = lazy(() => import('@/pages/assets/detail/asset-detail.page').then((m) => ({ default: m.AssetDetailPage })));
const AssetEditPage = lazy(() => import('@/pages/assets/edit/asset-edit.page').then((m) => ({ default: m.AssetEditPage })));
const SuppliersListPage = lazy(() => import('@/pages/suppliers/list/suppliers-list.page').then((m) => ({ default: m.SuppliersListPage })));
const SupplierNewPage = lazy(() => import('@/pages/suppliers/new/supplier-new.page').then((m) => ({ default: m.SupplierNewPage })));
const SupplierDetailPage = lazy(() => import('@/pages/suppliers/detail/supplier-detail.page').then((m) => ({ default: m.SupplierDetailPage })));
const SupplierEditPage = lazy(() => import('@/pages/suppliers/edit/supplier-edit.page').then((m) => ({ default: m.SupplierEditPage })));
const ProblemsListPage = lazy(() => import('@/pages/itsm/problems/problems-list.page').then((m) => ({ default: m.ProblemsListPage })));
const ProblemDetailPage = lazy(() => import('@/pages/itsm/problems/problem-detail.page').then((m) => ({ default: m.ProblemDetailPage })));
const ProblemNewPage = lazy(() => import('@/pages/itsm/problems/problem-new.page').then((m) => ({ default: m.ProblemNewPage })));
const ChangesListPage = lazy(() => import('@/pages/itsm/changes/changes-list.page').then((m) => ({ default: m.ChangesListPage })));
const ChangeDetailPage = lazy(() => import('@/pages/itsm/changes/change-detail.page').then((m) => ({ default: m.ChangeDetailPage })));
const ChangeNewPage = lazy(() => import('@/pages/itsm/changes/change-new.page').then((m) => ({ default: m.ChangeNewPage })));
const KnowledgeBaseListPage = lazy(() => import('@/pages/knowledge-base/list/knowledge-base-list.page').then((m) => ({ default: m.KnowledgeBaseListPage })));
const ArticleDetailPage = lazy(() => import('@/pages/knowledge-base/detail/article-detail.page').then((m) => ({ default: m.ArticleDetailPage })));
const CreateArticlePage = lazy(() => import('@/pages/knowledge-base/create/create-article.page').then((m) => ({ default: m.CreateArticlePage })));

const LoginPage = lazy(() => import('@/pages/auth/login/login.page').then((m) => ({ default: m.LoginPage })));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/forgot-password/forgot-password.page').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/pages/auth/reset-password/reset-password.page').then((m) => ({ default: m.ResetPasswordPage })));

const DashboardPage = lazy(() => import('@/pages/dashboard/dashboard.page').then((m) => ({ default: m.DashboardPage })));
const ServiceOrdersListPage = lazy(() => import('@/pages/service-orders/list/service-orders-list.page').then((m) => ({ default: m.ServiceOrdersListPage })));
const CreateServiceOrderPage = lazy(() => import('@/pages/service-orders/create/create-service-order.page').then((m) => ({ default: m.CreateServiceOrderPage })));
const EditServiceOrderPage = lazy(() => import('@/pages/service-orders/edit/edit-service-order.page').then((m) => ({ default: m.EditServiceOrderPage })));
const ServiceOrderDetailPage = lazy(() => import('@/pages/service-orders/detail/service-order-detail.page').then((m) => ({ default: m.ServiceOrderDetailPage })));
const ServiceOrderPrintPage = lazy(() => import('@/pages/service-orders/print/service-order-print.page').then((m) => ({ default: m.ServiceOrderPrintPage })));
const ClientsListPage = lazy(() => import('@/pages/clients/list/clients-list.page').then((m) => ({ default: m.ClientsListPage })));
const ClientDetailPage = lazy(() => import('@/pages/clients/detail/client-detail.page').then((m) => ({ default: m.ClientDetailPage })));
const ClientCreatePage = lazy(() => import('@/pages/clients/create/client-create.page').then((m) => ({ default: m.ClientCreatePage })));
const ClientEditPage = lazy(() => import('@/pages/clients/edit/client-edit.page').then((m) => ({ default: m.ClientEditPage })));
const UsersListPage = lazy(() => import('@/pages/users/list/users-list.page').then((m) => ({ default: m.UsersListPage })));
const SchedulesPage = lazy(() => import('@/pages/schedules/calendar/schedules.page').then((m) => ({ default: m.SchedulesPage })));
const ReportsPage = lazy(() => import('@/pages/reports/reports.page').then((m) => ({ default: m.ReportsPage })));
const NotificationsPage = lazy(() => import('@/pages/notifications/notifications.page').then((m) => ({ default: m.NotificationsPage })));
const AuditPage = lazy(() => import('@/pages/audit/audit.page').then((m) => ({ default: m.AuditPage })));
const SettingsPage = lazy(() => import('@/pages/settings/settings.page').then((m) => ({ default: m.SettingsPage })));
const ProfilePage = lazy(() => import('@/pages/profile/profile.page').then((m) => ({ default: m.ProfilePage })));
const NfseEmitPage = lazy(() => import('@/pages/nfse/nfse-emit.page').then((m) => ({ default: m.default })));
const NfseDetailPage = lazy(() => import('@/pages/nfse/nfse-detail.page').then((m) => ({ default: m.default })));
const ContractsListPage = lazy(() => import('@/pages/contracts/contracts-list.page').then((m) => ({ default: m.default })));

// FASE 1 Pages
const MeasurementsListPage = lazy(() => import('@/pages/measurements/list/measurements-list.page').then((m) => ({ default: m.MeasurementsListPage })));
const MeasurementDetailPage = lazy(() => import('@/pages/measurements/detail/measurements-detail.page').then((m) => ({ default: m.MeasurementDetailPage })));
const VehiclesListPage = lazy(() => import('@/pages/vehicles/vehicles-list.page').then((m) => ({ default: m.VehiclesListPage })));
const VehicleCreatePage = lazy(() => import('@/pages/vehicles/create/vehicle-create.page').then((m) => ({ default: m.VehicleCreatePage })));
const VehicleEditPage = lazy(() => import('@/pages/vehicles/edit/vehicle-edit.page').then((m) => ({ default: m.VehicleEditPage })));
const DriversListPage = lazy(() => import('@/pages/drivers/drivers-list.page').then((m) => ({ default: m.DriversListPage })));
const DriverCreatePage = lazy(() => import('@/pages/drivers/create/driver-create.page').then((m) => ({ default: m.DriverCreatePage })));
const DriverEditPage = lazy(() => import('@/pages/drivers/edit/driver-edit.page').then((m) => ({ default: m.DriverEditPage })));
const CostsListPage = lazy(() => import('@/pages/costs/costs-list.page').then((m) => ({ default: m.CostsListPage })));
const CostCreatePage = lazy(() => import('@/pages/costs/create/cost-create.page').then((m) => ({ default: m.CostCreatePage })));
const CostEditPage = lazy(() => import('@/pages/costs/edit/cost-edit.page').then((m) => ({ default: m.CostEditPage })));
const GlossListPage = lazy(() => import('@/pages/gloss/gloss-list.page').then((m) => ({ default: m.GlossListPage })));

const NotFoundPage = lazy(() => import('@/pages/not-found.page').then((m) => ({ default: m.NotFoundPage })));

function Lazy({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

export const appRouter = createBrowserRouter([
  {
    path: appRoutes.login,
    element: (
      <PublicOnlyRoute>
        <Lazy>
          <LoginPage />
        </Lazy>
      </PublicOnlyRoute>
    )
  },
  {
    path: appRoutes.forgotPassword,
    element: (
      <PublicOnlyRoute>
        <Lazy>
          <ForgotPasswordPage />
        </Lazy>
      </PublicOnlyRoute>
    )
  },
  {
    path: appRoutes.resetPassword,
    element: (
      <PublicOnlyRoute>
        <Lazy>
          <ResetPasswordPage />
        </Lazy>
      </PublicOnlyRoute>
    )
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShellLayout />,
        children: [
          {
            path: appRoutes.dashboard,
            element: (
              <Lazy>
                <DashboardPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.serviceOrders,
            element: (
              <Lazy>
                <ServiceOrdersListPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.serviceOrderNew,
            element: (
              <Lazy>
                <CreateServiceOrderPage />
              </Lazy>
            )
          },
          {
            path: `${appRoutes.serviceOrders}/:id`,
            element: (
              <Lazy>
                <ServiceOrderDetailPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.serviceOrderEdit,
            element: (
              <Lazy>
                <EditServiceOrderPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.serviceOrderPrint,
            element: (
              <Lazy>
                <ServiceOrderPrintPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.clients,
            element: (
              <Lazy>
                <ClientsListPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.clientNew,
            element: (
              <Lazy>
                <ClientCreatePage />
              </Lazy>
            )
          },
          {
            path: `${appRoutes.clients}/:id`,
            element: (
              <Lazy>
                <ClientDetailPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.clientEdit,
            element: (
              <Lazy>
                <ClientEditPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.users,
            element: (
              <Lazy>
                <UsersListPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.schedules,
            element: (
              <Lazy>
                <SchedulesPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.reports,
            element: (
              <Lazy>
                <ReportsPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.notifications,
            element: (
              <Lazy>
                <NotificationsPage />
              </Lazy>
            )
          },
          {
            path: appRoutes.audit,
            element: <ProtectedRoute roles={['SUPER_ADMIN', 'OPERATIONS_MANAGER']} />,
            children: [
              {
                index: true,
                element: (
                  <Lazy>
                    <AuditPage />
                  </Lazy>
                )
              }
            ]
          },
          {
            path: appRoutes.settings,
            element: <ProtectedRoute roles={['SUPER_ADMIN', 'OPERATIONS_MANAGER']} />,
            children: [
              {
                index: true,
                element: (
                  <Lazy>
                    <SettingsPage />
                  </Lazy>
                )
              }
            ]
          },
          {
            path: appRoutes.profile,
            element: (
              <Lazy>
                <ProfilePage />
              </Lazy>
            )
          },
          // Invoices
          {
            path: appRoutes.invoices,
            element: <Lazy><InvoicesListPage /></Lazy>
          },
          {
            path: appRoutes.invoiceNew,
            element: <Lazy><EmitInvoicePage /></Lazy>
          },
          {
            path: `${appRoutes.invoices}/:id`,
            element: <Lazy><InvoiceDetailPage /></Lazy>
          },
          {
            path: appRoutes.invoicePrint,
            element: <Lazy><InvoicePrintPage /></Lazy>
          },
          // Assets
          {
            path: appRoutes.assets,
            element: <Lazy><AssetsListPage /></Lazy>
          },
          {
            path: appRoutes.assetNew,
            element: <Lazy><AssetNewPage /></Lazy>
          },
          {
            path: `${appRoutes.assets}/:id`,
            element: <Lazy><AssetDetailPage /></Lazy>
          },
          {
            path: appRoutes.assetEdit,
            element: <Lazy><AssetEditPage /></Lazy>
          },
          // Suppliers
          {
            path: appRoutes.suppliers,
            element: <Lazy><SuppliersListPage /></Lazy>
          },
          {
            path: appRoutes.supplierNew,
            element: <Lazy><SupplierNewPage /></Lazy>
          },
          {
            path: `${appRoutes.suppliers}/:id`,
            element: <Lazy><SupplierDetailPage /></Lazy>
          },
          {
            path: appRoutes.supplierEdit,
            element: <Lazy><SupplierEditPage /></Lazy>
          },
          // ITSM
          {
            path: appRoutes.itsmProblems,
            element: <Lazy><ProblemsListPage /></Lazy>
          },
          {
            path: appRoutes.itsmProblemNew,
            element: <Lazy><ProblemNewPage /></Lazy>
          },
          {
            path: appRoutes.itsmProblemDetail,
            element: <Lazy><ProblemDetailPage /></Lazy>
          },
          {
            path: appRoutes.itsmChanges,
            element: <Lazy><ChangesListPage /></Lazy>
          },
          {
            path: appRoutes.itsmChangeNew,
            element: <Lazy><ChangeNewPage /></Lazy>
          },
          {
            path: appRoutes.itsmChangeDetail,
            element: <Lazy><ChangeDetailPage /></Lazy>
          },
          // Knowledge Base
          {
            path: appRoutes.knowledgeBase,
            element: <Lazy><KnowledgeBaseListPage /></Lazy>
          },
          {
            path: appRoutes.knowledgeBaseNew,
            element: <Lazy><CreateArticlePage /></Lazy>
          },
          {
            path: `${appRoutes.knowledgeBase}/:id`,
            element: <Lazy><ArticleDetailPage /></Lazy>
          },
          // NFS-e (Fiscal)
          {
            path: '/nfse/emitir/:serviceOrderId/:invoiceId',
            element: <Lazy><NfseEmitPage /></Lazy>
          },
          {
            path: '/nfse/:nfseId',
            element: <Lazy><NfseDetailPage /></Lazy>
          },
          // Contracts (Recurring Billing)
          {
            path: '/contracts',
            element: <Lazy><ContractsListPage /></Lazy>
          },
          // FASE 1 - Measurements
          {
            path: '/measurements',
            element: <Lazy><MeasurementsListPage /></Lazy>
          },
          {
            path: '/measurements/:id',
            element: <Lazy><MeasurementDetailPage /></Lazy>
          },
          // FASE 1 - Vehicles
          {
            path: '/vehicles',
            element: <Lazy><VehiclesListPage /></Lazy>
          },
          {
            path: '/vehicles/create',
            element: <Lazy><VehicleCreatePage /></Lazy>
          },
          {
            path: '/vehicles/:id/edit',
            element: <Lazy><VehicleEditPage /></Lazy>
          },
          // FASE 1 - Drivers
          {
            path: '/drivers',
            element: <Lazy><DriversListPage /></Lazy>
          },
          {
            path: '/drivers/create',
            element: <Lazy><DriverCreatePage /></Lazy>
          },
          {
            path: '/drivers/:id/edit',
            element: <Lazy><DriverEditPage /></Lazy>
          },
          // FASE 1 - Costs
          {
            path: '/costs',
            element: <Lazy><CostsListPage /></Lazy>
          },
          {
            path: '/costs/create',
            element: <Lazy><CostCreatePage /></Lazy>
          },
          {
            path: '/costs/:id/edit',
            element: <Lazy><CostEditPage /></Lazy>
          },
          // FASE 1 - Gloss
          {
            path: '/gloss',
            element: <Lazy><GlossListPage /></Lazy>
          },
          {
            path: '*',
            element: (
              <Lazy>
                <NotFoundPage />
              </Lazy>
            )
          }
        ]
      }
    ]
  }
]);
