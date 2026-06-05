import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import timeGridPlugin from '@fullcalendar/timegrid';
import ptBr from '@fullcalendar/core/locales/pt-br';
import type { DatesSetArg, EventClickArg, EventContentArg, EventInput } from '@fullcalendar/core';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPinned,
  RefreshCw,
  Search,
  Users
} from 'lucide-react';

import { serviceOrderStatusLabel, serviceOrderStatusTone } from '@/entities/service-order/status-map';
import type { ServiceOrderStatus } from '@/entities/service-order/types';
import { useSchedules, type Schedule } from '@/features/schedules/api/schedules.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  FilterBar,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge
} from '@/shared/ui';

import '../../pages.css';
import './schedules.page.css';

const confirmationLabel: Record<string, string> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Rejeitado'
};

const confirmationTone: Record<string, 'blue' | 'orange' | 'green' | 'red' | 'gray'> = {
  PENDING: 'orange',
  CONFIRMED: 'green',
  REJECTED: 'red'
};

const orderStatusOptions = [
  { value: '', label: 'Todos os status' },
  ...Object.entries(serviceOrderStatusLabel).map(([value, label]) => ({ value, label }))
];

function buildDefaultRange(): { startDate: string; endDate: string } {
  const now = new Date();

  return {
    startDate: startOfMonth(now).toISOString(),
    endDate: endOfMonth(now).toISOString()
  };
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

function isServiceOrderStatus(value: string): value is ServiceOrderStatus {
  return value in serviceOrderStatusLabel;
}

function getScheduleTitle(schedule: Schedule): string {
  const orderNumber = schedule.serviceOrder?.orderNumber;
  const title = schedule.serviceOrder?.title ?? 'Ordem sem titulo';
  const prefix = typeof orderNumber === 'number' ? `OS #${orderNumber}` : 'OS';

  return `${prefix} - ${title}`;
}

function getScheduleTone(schedule: Schedule): 'blue' | 'orange' | 'green' | 'red' | 'gray' {
  const status = schedule.serviceOrder?.status;

  if (status && isServiceOrderStatus(status)) {
    return serviceOrderStatusTone[status];
  }

  return 'gray';
}

function getConfirmationTone(status: string): 'blue' | 'orange' | 'green' | 'red' | 'gray' {
  return confirmationTone[status] ?? 'gray';
}

function getConfirmationLabel(status: string): string {
  return confirmationLabel[status] ?? status;
}

function formatDateTime(value: string): string {
  return format(new Date(value), 'dd/MM/yyyy HH:mm');
}

function getServiceOrderStatusLabel(value?: string | null): string {
  if (value && isServiceOrderStatus(value)) {
    return serviceOrderStatusLabel[value];
  }

  return 'Indefinido';
}

function ScheduleEventContent({ event, timeText }: EventContentArg): React.JSX.Element {
  const schedule = event.extendedProps.schedule as Schedule;
  const tone = getScheduleTone(schedule);
  const confirmation = getConfirmationLabel(schedule.confirmationStatus);

  return (
    <div className={`schedule-event schedule-event-${tone}`}>
      <div className="schedule-event-topline">
        <span className="schedule-event-time">{timeText}</span>
        <span className={`schedule-event-chip schedule-event-chip-${getConfirmationTone(schedule.confirmationStatus)}`}>
          {confirmation}
        </span>
      </div>
      <div className="schedule-event-title">{getScheduleTitle(schedule)}</div>
      <div className="schedule-event-meta">
        <span>{schedule.team?.name ?? 'Equipe nao atribuida'}</span>
        <span>{schedule.technician?.fullName ?? 'Tecnico nao definido'}</span>
      </div>
    </div>
  );
}

export function SchedulesPage(): React.JSX.Element {
  const navigate = useNavigate();

  const [visibleRange, setVisibleRange] = useState(buildDefaultRange);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [teamId, setTeamId] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [confirmationStatus, setConfirmationStatus] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);

  const schedulesQuery = useSchedules({
    startDate: visibleRange.startDate,
    endDate: visibleRange.endDate,
    status: orderStatus || undefined,
    teamId: teamId || undefined,
    technicianId: technicianId || undefined,
    limit: 500
  });

  const rawSchedules = useMemo(() => schedulesQuery.data?.items ?? [], [schedulesQuery.data?.items]);

  const technicianOptions = useMemo(() => {
    const items = new Map<string, string>();

    for (const schedule of rawSchedules) {
      if (schedule.technician?.id && schedule.technician?.fullName) {
        items.set(schedule.technician.id, schedule.technician.fullName);
      }
    }

    return [
      { value: '', label: 'Todos os tecnicos' },
      ...Array.from(items.entries()).map(([value, label]) => ({ value, label }))
    ];
  }, [rawSchedules]);

  const teamOptions = useMemo(() => {
    const items = new Map<string, string>();

    for (const schedule of rawSchedules) {
      if (schedule.team?.id && schedule.team?.name) {
        items.set(schedule.team.id, schedule.team.name);
      }
    }

    return [
      { value: '', label: 'Todas as equipes' },
      ...Array.from(items.entries()).map(([value, label]) => ({ value, label }))
    ];
  }, [rawSchedules]);

  const filteredSchedules = useMemo(() => {
    const query = normalizeText(search);

    return rawSchedules.filter((schedule) => {
      if (orderStatus && schedule.serviceOrder?.status !== orderStatus) {
        return false;
      }

      if (teamId && schedule.teamId !== teamId) {
        return false;
      }

      if (technicianId && schedule.technicianId !== technicianId) {
        return false;
      }

      if (confirmationStatus && schedule.confirmationStatus !== confirmationStatus) {
        return false;
      }

      if (query) {
        const searchableText = [
          schedule.serviceOrder?.orderNumber?.toString(),
          schedule.serviceOrder?.title,
          schedule.serviceOrder?.client?.name,
          schedule.team?.name,
          schedule.technician?.fullName,
          schedule.notes
        ]
          .map(normalizeText)
          .join(' ');

        if (!searchableText.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [confirmationStatus, orderStatus, rawSchedules, search, teamId, technicianId]);

  const selectedSchedule = useMemo(() => {
    if (!selectedScheduleId) {
      return filteredSchedules[0] ?? null;
    }

    return filteredSchedules.find((schedule) => schedule.id === selectedScheduleId) ?? filteredSchedules[0] ?? null;
  }, [filteredSchedules, selectedScheduleId]);

  useEffect(() => {
    if (!filteredSchedules.length) {
      if (selectedScheduleId !== null) {
        setSelectedScheduleId(null);
      }

      return;
    }

    const isSelectedVisible = filteredSchedules.some((schedule) => schedule.id === selectedScheduleId);

    if (!isSelectedVisible) {
      const firstSchedule = filteredSchedules[0];
      if (firstSchedule) {
        setSelectedScheduleId(firstSchedule.id);
      }
    }
  }, [filteredSchedules, selectedScheduleId]);

  const calendarEvents = useMemo<EventInput[]>(
    () =>
      filteredSchedules.map((schedule) => ({
        id: schedule.id,
        title: getScheduleTitle(schedule),
        start: schedule.scheduledStart,
        end: schedule.scheduledEnd,
        classNames: ['schedule-event-shell', `schedule-tone-${getScheduleTone(schedule)}`],
        extendedProps: { schedule }
      })),
    [filteredSchedules]
  );

  const metrics = useMemo(() => {
    const total = filteredSchedules.length;
    const confirmed = filteredSchedules.filter((schedule) => schedule.confirmationStatus === 'CONFIRMED').length;
    const pending = filteredSchedules.filter((schedule) => schedule.confirmationStatus === 'PENDING').length;
    const rejected = filteredSchedules.filter((schedule) => schedule.confirmationStatus === 'REJECTED').length;
    const teams = new Set(filteredSchedules.map((schedule) => schedule.team?.id).filter(Boolean));
    const technicians = new Set(filteredSchedules.map((schedule) => schedule.technician?.id).filter(Boolean));

    return { total, confirmed, pending, rejected, teams: teams.size, technicians: technicians.size };
  }, [filteredSchedules]);

  function handleResetFilters(): void {
    setSearch('');
    setOrderStatus('');
    setTeamId('');
    setTechnicianId('');
    setConfirmationStatus('');
  }

  function handleEventClick(arg: EventClickArg): void {
    arg.jsEvent.preventDefault();

    const schedule = arg.event.extendedProps.schedule as Schedule;
    setSelectedScheduleId(schedule.id);
    void navigate(`${appRoutes.serviceOrders}/${schedule.serviceOrderId}`);
  }

  function handleDatesSet(arg: DatesSetArg): void {
    setVisibleRange({
      startDate: arg.start.toISOString(),
      endDate: arg.end.toISOString()
    });
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operacoes de campo"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Agenda' }
            ]}
          />
        }
        title="Agenda operacional"
        subtitle="Planejamento diario, semanal e mensal com FullCalendar, filtros de equipe e atalho para a OS."
      />

      {schedulesQuery.isError ? (
        <Alert
          variant="danger"
          title="Nao foi possivel carregar a agenda"
          message={getApiErrorMessage(schedulesQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void schedulesQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : null}

      <section className="schedule-metrics">
        <Card className="schedule-metric-card">
          <div className="schedule-metric-label">
            <CalendarDays size={14} />
            Eventos na janela
          </div>
          <div className="schedule-metric-value">{metrics.total}</div>
        </Card>
        <Card className="schedule-metric-card">
          <div className="schedule-metric-label">
            <CheckCircle2 size={14} />
            Confirmados
          </div>
          <div className="schedule-metric-value">{metrics.confirmed}</div>
        </Card>
        <Card className="schedule-metric-card">
          <div className="schedule-metric-label">
            <Clock3 size={14} />
            Pendentes
          </div>
          <div className="schedule-metric-value">{metrics.pending}</div>
        </Card>
        <Card className="schedule-metric-card">
          <div className="schedule-metric-label">
            <Users size={14} />
            Equipes / tecnicos
          </div>
          <div className="schedule-metric-value">
            {metrics.teams} / {metrics.technicians}
          </div>
        </Card>
      </section>

      <FilterBar
        actions={
          <>
            <Button variant="secondary" onClick={handleResetFilters}>
              Limpar filtros
            </Button>
            <Button onClick={() => void schedulesQuery.refetch()}>
              <RefreshCw size={14} />
              Atualizar
            </Button>
          </>
        }
      >
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          label="Buscar"
          placeholder="OS, cliente, tecnico ou nota"
        />
        <Select
          label="Status da OS"
          value={orderStatus}
          onChange={(event) => setOrderStatus(event.target.value)}
          options={orderStatusOptions}
        />
        <Select
          label="Equipe"
          value={teamId}
          onChange={(event) => setTeamId(event.target.value)}
          options={teamOptions}
        />
        <Select
          label="Tecnico"
          value={technicianId}
          onChange={(event) => setTechnicianId(event.target.value)}
          options={technicianOptions}
        />
        <Select
          label="Confirmacao"
          value={confirmationStatus}
          onChange={(event) => setConfirmationStatus(event.target.value)}
          options={[
            { value: '', label: 'Todas as confirmacoes' },
            { value: 'PENDING', label: 'Pendente' },
            { value: 'CONFIRMED', label: 'Confirmado' },
            { value: 'REJECTED', label: 'Rejeitado' }
          ]}
        />
      </FilterBar>

      <div className="schedule-layout">
        <Card title="Calendario" subtitle="Use o seletor de visualizacao do FullCalendar para alternar entre mes, semana e lista." className="schedule-calendar-card">
          {schedulesQuery.isLoading ? (
            <div className="schedule-loading">
              <Skeleton height={18} width="42%" />
              <Skeleton height={18} width="72%" />
              <Skeleton height={18} width="64%" />
              <Skeleton height={18} width="88%" />
              <Skeleton height={18} width="53%" />
              <Skeleton height={18} width="60%" />
            </div>
          ) : filteredSchedules.length === 0 ? (
            <EmptyState
              title="Nenhum agendamento encontrado"
              description="Ajuste o periodo, o status da OS ou os filtros de equipe e tecnico."
              icon={<CalendarClock size={18} />}
              action={
                <Button variant="secondary" onClick={handleResetFilters}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
              initialView="timeGridWeek"
              locale={ptBr}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
              }}
              buttonText={{
                today: 'Hoje',
                month: 'Mes',
                week: 'Semana',
                day: 'Dia',
                list: 'Lista'
              }}
              height="auto"
              expandRows
              nowIndicator
              navLinks
              editable={false}
              selectable={false}
              weekends
              dayMaxEventRows={4}
              eventDisplay="block"
              firstDay={1}
              eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              slotMinTime="07:00:00"
              slotMaxTime="20:00:00"
              allDaySlot={false}
              events={calendarEvents}
              datesSet={handleDatesSet}
              eventClick={handleEventClick}
              eventContent={(arg) => <ScheduleEventContent {...arg} />}
              eventClassNames={(arg) => {
                const schedule = arg.event.extendedProps.schedule as Schedule;
                return [`schedule-tone-${getScheduleTone(schedule)}`];
              }}
            />
          )}
        </Card>

        <div className="schedule-sidebar">
          <Card title="Detalhes do agendamento" subtitle="Resumo rapido do evento selecionado">
            {selectedSchedule ? (
              <div className="schedule-detail">
                <div className="schedule-detail-title">{getScheduleTitle(selectedSchedule)}</div>
                <div className="schedule-detail-row">
                  <span className="schedule-detail-label">Periodo</span>
                  <span className="schedule-detail-value">
                    {formatDateTime(selectedSchedule.scheduledStart)} - {formatDateTime(selectedSchedule.scheduledEnd)}
                  </span>
                </div>
                <div className="schedule-detail-row">
                  <span className="schedule-detail-label">Cliente</span>
                  <span className="schedule-detail-value">{selectedSchedule.serviceOrder?.client?.name ?? '-'}</span>
                </div>
                <div className="schedule-detail-row">
                  <span className="schedule-detail-label">Equipe</span>
                  <span className="schedule-detail-value">{selectedSchedule.team?.name ?? '-'}</span>
                </div>
                <div className="schedule-detail-row">
                  <span className="schedule-detail-label">Tecnico</span>
                  <span className="schedule-detail-value">{selectedSchedule.technician?.fullName ?? '-'}</span>
                </div>
                <div className="schedule-detail-row">
                  <span className="schedule-detail-label">Status da OS</span>
                  {(() => {
                    const serviceOrderStatus = selectedSchedule.serviceOrder?.status;

                    return (
                      <StatusBadge
                        label={getServiceOrderStatusLabel(serviceOrderStatus)}
                        tone={
                          serviceOrderStatus && isServiceOrderStatus(serviceOrderStatus)
                            ? serviceOrderStatusTone[serviceOrderStatus]
                            : 'gray'
                        }
                      />
                    );
                  })()}
                </div>
                <div className="schedule-detail-row">
                  <span className="schedule-detail-label">Confirmacao</span>
                  <StatusBadge
                    label={getConfirmationLabel(selectedSchedule.confirmationStatus)}
                    tone={getConfirmationTone(selectedSchedule.confirmationStatus)}
                  />
                </div>
                {selectedSchedule.notes ? (
                  <div className="schedule-detail-notes">
                    <span className="schedule-detail-label">Observacoes</span>
                    <p>{selectedSchedule.notes}</p>
                  </div>
                ) : null}
                <div className="schedule-detail-actions">
                  <Link to={`${appRoutes.serviceOrders}/${selectedSchedule.serviceOrderId}`}>
                    <Button>Abrir OS</Button>
                  </Link>
                  <Button variant="secondary" onClick={() => setSelectedScheduleId(null)}>
                    Destacar primeiro
                  </Button>
                </div>
                <div className="schedule-detail-meta">
                  <span>
                    <MapPinned size={14} />
                    Janela atualizada: {format(new Date(visibleRange.startDate), 'dd/MM/yyyy')}
                  </span>
                  <span>
                    <CalendarClock size={14} />
                    Baseada na navegacao do calendario
                  </span>
                </div>
              </div>
            ) : (
              <EmptyState
                title="Nenhum evento selecionado"
                description="Clique em um evento no calendario para ver os detalhes completos."
                icon={<CalendarDays size={18} />}
              />
            )}
          </Card>

          <Card title="Legenda" subtitle="Leitura rapida da agenda">
            <div className="schedule-legend">
              <div className="schedule-legend-item">
                <span className="schedule-legend-dot schedule-tone-blue" />
                <span>Planejado ou em fila</span>
              </div>
              <div className="schedule-legend-item">
                <span className="schedule-legend-dot schedule-tone-green" />
                <span>Concluido ou confirmado</span>
              </div>
              <div className="schedule-legend-item">
                <span className="schedule-legend-dot schedule-tone-orange" />
                <span>Em atencao ou pendente</span>
              </div>
              <div className="schedule-legend-item">
                <span className="schedule-legend-dot schedule-tone-red" />
                <span>Cancelado ou rejeitado</span>
              </div>
            </div>
          </Card>

          <Card title="Observacoes operacionais" subtitle="Atalhos de leitura">
            <div className="schedule-notes">
              <div className="schedule-note">
                <Search size={14} />
                O campo de busca filtra OS, cliente, equipe, tecnico e notas diretamente no front end.
              </div>
              <div className="schedule-note">
                <CalendarClock size={14} />
                O calendario consulta o backend conforme a janela visivel mudando entre mes, semana e dia.
              </div>
              <div className="schedule-note">
                <CheckCircle2 size={14} />
                Clique em um compromisso para abrir a ordem de servico associada.
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
