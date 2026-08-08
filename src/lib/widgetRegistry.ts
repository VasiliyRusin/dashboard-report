/**
 * Widget registry — single source of truth for all dashboard widgets.
 *
 * To add a new chart:
 * 1. Create a component in `components/widgets/`.
 * 2. Import it here and add an entry to `WIDGET_REGISTRY`.
 * 3. Done — the dashboard will auto-discover and render it.
 */

import type { Component } from 'vue'
import type { WidgetCategory, WidgetProps } from '@/types'

// Team-level widgets
import TeamHoursBar from '@/components/widgets/TeamHoursBar.vue'
import TeamQueueStackBar from '@/components/widgets/TeamQueueStackBar.vue'
import TeamStatusPie from '@/components/widgets/TeamStatusPie.vue'
import TeamQueueHoursPie from '@/components/widgets/TeamQueueHoursPie.vue'
import TeamDailyHoursLine from '@/components/widgets/TeamDailyHoursLine.vue'
import TeamStoryPointsBar from '@/components/widgets/TeamStoryPointsBar.vue'
import TeamNoTrackYesterday from '@/components/widgets/TeamNoTrackYesterday.vue'
import TeamDebugPercentage from '@/components/widgets/TeamDebugPercentage.vue'
import TeamOverview from '@/components/widgets/TeamOverview.vue'

// Trend widgets
import TrendWeeklyHoursLine from '@/components/widgets/TrendWeeklyHoursLine.vue'
import TrendMonthlyTeamBar from '@/components/widgets/TrendMonthlyTeamBar.vue'
import TrendMonthlyDevLines from '@/components/widgets/TrendMonthlyDevLines.vue'
import TrendCumulativeLine from '@/components/widgets/TrendCumulativeLine.vue'
import TrendRollingAvgLine from '@/components/widgets/TrendRollingAvgLine.vue'
import TrendWeekdayHeatmap from '@/components/widgets/TrendWeekdayHeatmap.vue'
import TrendEstimateScatter from '@/components/widgets/TrendEstimateScatter.vue'
import TrendEstimateAccuracyBar from '@/components/widgets/TrendEstimateAccuracyBar.vue'
import TrendRequiredVsTracked from '@/components/widgets/TrendRequiredVsTracked.vue'
import TrendFeatureBugCapacity from '@/components/widgets/TrendFeatureBugCapacity.vue'

// Developer-level widgets
import DevDayOfWeekBar from '@/components/widgets/DevDayOfWeekBar.vue'
import DevStatusPie from '@/components/widgets/DevStatusPie.vue'
import DevQueuePie from '@/components/widgets/DevQueuePie.vue'
import DevDailyHoursLine from '@/components/widgets/DevDailyHoursLine.vue'
import DevTopTicketsBar from '@/components/widgets/DevTopTicketsBar.vue'
import DevSummary from '@/components/widgets/DevSummary.vue'
import DevEstimateOverBudget from '@/components/widgets/DevEstimateOverBudget.vue'
import DevEstimateDonut from '@/components/widgets/DevEstimateDonut.vue'
import DevAllTicketsTable from '@/components/widgets/DevAllTicketsTable.vue'
import DevDebugDonut from '@/components/widgets/DevDebugDonut.vue'

export interface WidgetDefinition extends WidgetProps {
  component: Component
}

export const WIDGET_REGISTRY: WidgetDefinition[] = [
  // ─── Team / Overview ──────────────────────────────────────────────────
  {
    id: 'team-overview',
    title: 'Обзор команды',
    description: 'Сводка по всей команде: часы, тикеты, разработчики',
    icon: '📊',
    category: 'overview' as WidgetCategory,
    dataLevel: 'overview',
    component: TeamOverview,
    formula: 'Показывает 6 метрик из заголовка отчёта:\n• Разработчиков — кол-во уникальных сотрудников с часами > 0\n• Тикетов — кол-во уникальных ключей (Ключ)\n• Всего часов — сумма всех часов из колонки «Итого» (или суммы дневных ячеек)\n• Среднее на человека = Всего часов ÷ Разработчиков\n• Даты берутся из метаданных файла (Дата начала / Дата окончания)',
  },
  {
    id: 'team-hours-bar',
    title: 'Часы по разработчикам',
    description: 'Общее количество часов по каждому разработчику',
    icon: '⏰',
    category: 'time' as WidgetCategory,
    dataLevel: 'team',
    component: TeamHoursBar,
    formula: 'Для каждого разработчика суммируются часы по всем его тикетам:\n\nСумма(totalSpent) по всем тикетам разработчика\n\nВ timesheet-формате totalSpent = колонка «Итого, ч»\nВ matrix-формате totalSpent = значение в ячейке (разработчик × тикет)',
  },
  {
    id: 'team-queue-stack',
    title: 'Часы по очередям',
    description: 'Распределение часов по очередям (stacked bar)',
    icon: '📚',
    category: 'distribution' as WidgetCategory,
    dataLevel: 'team',
    component: TeamQueueStackBar,
    formula: 'Для каждого разработчика часы группируются по полю «Очередь»:\n\nhoursByQueue[очередь] = Сумма(totalSpent) по тикетам этой очереди\n\nКаждый сегмент столбца = одна очередь. Столбец = разработчик.',
  },
  {
    id: 'team-status-pie',
    title: 'Тикеты по статусам',
    description: 'Распределение всех тикетов по статусам',
    icon: '🔄',
    category: 'tickets' as WidgetCategory,
    dataLevel: 'team',
    component: TeamStatusPie,
    formula: 'Считается количество тикетов для каждого уникального значения поля «Статус»:\n\nticketsByStatus[статус] = количество тикетов с этим статусом\n\nВключает все тикеты всех разработчиков.',
  },
  {
    id: 'team-queue-hours-pie',
    title: 'Часы по проектам',
    description: 'Доля часов по каждому проекту/очереди',
    icon: '🥧',
    category: 'distribution' as WidgetCategory,
    dataLevel: 'team',
    component: TeamQueueHoursPie,
    formula: 'Сумма часов по всем тикетам каждой очереди:\n\nqueueHours[очередь] = Сумма(totalSpent) по всем тикетам этой очереди\n\nВ отличие от «Тикеты по статусам» здесь считаются часы, а не количество.',
  },
  {
    id: 'team-daily-hours',
    title: 'Дневная активность команды',
    description: 'Сумма часов команды по дням (тренд)',
    icon: '📈',
    category: 'trends' as WidgetCategory,
    dataLevel: 'team',
    component: TeamDailyHoursLine,
    formula: 'Сумма часов всех разработчиков по каждому дню:\n\nдля каждой дерты: byDate[дата] += часов в этот день\n\nИсточник: дневные ячейки timesheet-файла (колонки с датами).\n⚠️ Недоступно в matrix-формате («Сводный отчёт»).',
  },
  {
    id: 'team-story-points',
    title: 'Story Points',
    description: 'Сумма story points по разработчикам',
    icon: '🎯',
    category: 'workload' as WidgetCategory,
    dataLevel: 'team',
    component: TeamStoryPointsBar,
    formula: 'Сумма поля «Story Points» по всем тикетам разработчика:\n\ntotalStoryPoints = Сумма(storyPoints)\n\nТикеты без SP (поле пустое или 0) не учитываются.',
  },
  {
    id: 'team-no-track',
    title: 'Отсутствие трекинга',
    description: 'Кто не затрекал время за последний рабочий день',
    icon: '⏰',
    category: 'overview' as WidgetCategory,
    dataLevel: 'team',
    component: TeamNoTrackYesterday,
    formula: 'Для каждого разработчика проверяется:\n\n1. Берётся последний день из диапазона отчёта\n2. Предыдущий рабочий день определяется по производственному календарю (isdayoff.ru)\n3. Если часов в этот день = 0 и это был рабочий день → предупреждение ⚠️\n4. Дней без трека = сколько дней с последней записи часов\n\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'team-debug-percentage',
    title: 'Дебаг в фичах',
    description: 'Процент часов на дебаг и баги по каждому разработчику',
    icon: '🐞',
    category: 'overview' as WidgetCategory,
    dataLevel: 'team',
    component: TeamDebugPercentage,
    formula: 'Классификация тикетов:\n\n• isDebug = true, если: Теги содержат Debug/2xDebug, ИЛИ Статус = «Отладка», ИЛИ Тип = «Инцидент»\n• ticketType = «feature», если Тип = «Новая возможность»\n\ndebugPct = (часы на debug-тикеты ÷ всего часов) × 100%\nfeaturePct = (часы на feature-тикеты ÷ всего часов) × 100%',
  },

  // ─── Trends ───────────────────────────────────────────────────────────
  {
    id: 'trend-weekly-hours',
    title: 'Недельные часы по разработчикам',
    description: 'Тренд часов по неделям — один график, все разработчики',
    icon: '📉',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendWeeklyHoursLine,
    formula: 'Для каждого разработчика часы группируются по ISO-неделям (Пн–Вс):\n\n1. Каждая дата из timeEntries относится к началу своей недели\n2. Часы суммируются внутри каждой недели\n3. Каждая линия = один разработчик\n\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'trend-monthly-team',
    title: 'Месячная динамика команды',
    description: 'Сумма часов всей команды по месяцам',
    icon: '📅',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendMonthlyTeamBar,
    formula: 'Часы всех разработчиков группируются по месяцам (YYYY-MM):\n\n1. Берётся дата из каждой timeEntry → берётся YYYY-MM\n2. Суммируются часы внутри каждого месяца\n3. Зелёная линия = требуемые часы по производственному календарю\n   (кол-во рабочих дней × 8 часов × кол-во разработчиков)\n\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'trend-monthly-dev',
    title: 'Месячные часы по разработчикам',
    description: 'Сравнение месячной продуктивности каждого разработчика',
    icon: '📈',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendMonthlyDevLines,
    formula: 'Аналогично «Месячной динамике команды», но каждая линия = отдельный разработчик:\n\ndevMonthly[имя][месяц] = Сумма часов за этот месяц\n\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'trend-cumulative',
    title: 'Накопительные часы (burn-up)',
    description: 'Кумулятивная сумма часов команды по дням',
    icon: '⛰️',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendCumulativeLine,
    formula: 'Накопительная сумма (running total) по дням:\n\n1. Сортируем все даты по возрастанию\n2. cum += часов за день → точка графика\n3. Пунктир = кумулятивные требуемые часы\n   (рабочие дни × 8ч × кол-во разработчиков)\n\nПоказывает, идёт ли команда в срок.\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'trend-rolling-avg',
    title: 'Скользящее среднее (7 дней)',
    description: 'Сглаженный тренд дневной активности команды',
    icon: '〰️',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendRollingAvgLine,
    formula: 'Скользящее среднее с окном 7 дней:\n\nrolling[i] = (сумма часов за дни с i-6 по i) ÷ количество дней в окне\n\nСглаживает дневные выбросы (выходные, пиковые дни).\nСиняя линия = сырые дневные часы, оранжевая = сглаженный тренд.\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'trend-weekday-heatmap',
    title: 'Тепловая карта: дни недели',
    description: 'Интенсивность работы по разработчикам и дням недели',
    icon: '🔥',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendWeekdayHeatmap,
    formula: 'Матрица разработчик × день недели:\n\n1. Для каждой timeEntry определяется день недели (Пн–Вс)\n2. hoursByDayOfWeek[день] += часов\n3. Цвет ячейки = интенсивность (темнее = больше часов)\n\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'trend-estimate-scatter',
    title: 'Точность оценок (SP vs часы)',
    description: 'Каждая точка — тикет. Пунктир = идеальная оценка 1:1',
    icon: '🎯',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendEstimateScatter,
    formula: 'Диаграмма рассеяния для всех тикетов с SP > 0 и totalSpent > 0:\n\nОсь X = Story Points (план)\nОсь Y = totalSpent (фактические часы)\nПунктир = линия 1SP = 1 час (идеальная оценка)\n\nТочки выше линии = перерасход, ниже = недооценённые ресурсы.',
  },
  {
    id: 'trend-estimate-accuracy',
    title: 'Попадание в оценки',
    description: 'Тикеты в перерасходе / точно / недооценённые по разработчикам',
    icon: '📐',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendEstimateAccuracyBar,
    formula: 'Для каждого тикета с SP > 0 и часами > 0 считается ratio:\n\nratio = totalSpent ÷ storyPoints\n\nКлассификация:\n• 🔴 Перерасход: ratio > 1.15 (часов на 15%+ больше SP)\n• 🟢 Точно: 0.85 ≤ ratio ≤ 1.15\n• 🟡 Недооценено: ratio < 0.85\n\nСтолбец = разработчик, сегменты = количество тикетов каждой категории.',
  },
  {
    id: 'trend-required-vs-tracked',
    title: 'Требуемые vs затреканные часы',
    description: 'Расчёт по будним дням периода: кто перерабатывает, кто недорабатывает',
    icon: '⚖️',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendRequiredVsTracked,
    formula: 'Сравнение требуемых и фактических часов:\n\nrequired = рабочие дни из производственного календаря × 8 часов\ntracked = Сумма(totalSpent) по всем тикетам разработчика\ndelta = tracked − required\nutilization = (tracked ÷ required) × 100%\n\n🟢 delta < 0 — недоработка\n🔴 delta > 0 — переработка\nЕсли календарь недоступен — кол-во будних дней × 8ч.',
  },
  {
    id: 'trend-feature-bug-capacity',
    title: 'Фичи vs Баги по месяцам',
    description: 'Количество фич/багов/тестов и ёмкость команды на правки по месяцам',
    icon: '🔧',
    category: 'trends' as WidgetCategory,
    dataLevel: 'trends',
    component: TrendFeatureBugCapacity,
    formula: 'Тикеты классифицируются и группируются по месяцам:\n\nКлассификация (по Типу и Тегам):\n• Feature: Тип = «Новая возможность»\n• Bug: Тип = «Инцидент»\n• Debug: Теги содержат Debug/2xDebug\n\nДля каждого месяца:\n• Столбцы = количество тикетов каждого типа\n• Линия = % часов на дебаг от всех часов месяца',
  },

  // ─── Developer ────────────────────────────────────────────────────────
  {
    id: 'dev-summary',
    title: 'Карточка разработчика',
    description: 'Ключевые метрики по выбранному разработчику',
    icon: '👤',
    category: 'overview' as WidgetCategory,
    dataLevel: 'developer',
    component: DevSummary,
    formula: 'Метрики выбранного разработчика:\n• Всего часов — Сумма(totalSpent) по всем тикетам\n• Тикетов — количество тикетов\n• Story Points — Сумма(storyPoints)\n• Среднее на тикет = часы ÷ тикеты\n• Активных дней — дней с хотя бы одной записью часов\n• Среднее в день = periodHours ÷ активные дни',
  },
  {
    id: 'dev-day-of-week',
    title: 'Часы по дням недели',
    description: 'В какой день недели разработчик работает больше всего',
    icon: '📅',
    category: 'time' as WidgetCategory,
    dataLevel: 'developer',
    component: DevDayOfWeekBar,
    formula: 'Часы группируются по дню недели (Пн–Вс):\n\n1. Для каждой timeEntry определяется день недели\n2. hoursByDayOfWeek[день] += часов\n\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'dev-status-pie',
    title: 'Тикеты по статусам',
    description: 'Статусы тикетов выбранного разработчика',
    icon: '🔄',
    category: 'tickets' as WidgetCategory,
    dataLevel: 'developer',
    component: DevStatusPie,
    formula: 'Количество тикетов разработчика для каждого статуса:\n\nticketsByStatus[статус] = количество тикетов с этим статусом',
  },
  {
    id: 'dev-queue-pie',
    title: 'Часы по проектам',
    description: 'Распределение часов разработчика по проектам',
    icon: '🥧',
    category: 'distribution' as WidgetCategory,
    dataLevel: 'developer',
    component: DevQueuePie,
    formula: 'Часы разработчика по каждой очереди:\n\nhoursByQueue[очередь] = Сумма(totalSpent) по тикетам этой очереди\n\nПоказывает, на каких проектах разработчик тратит больше времени.',
  },
  {
    id: 'dev-daily-hours',
    title: 'Дневная активность',
    description: 'Часы разработчика по дням (timeline)',
    icon: '📈',
    category: 'trends' as WidgetCategory,
    dataLevel: 'developer',
    component: DevDailyHoursLine,
    formula: 'Часы по каждому дню из timeEntries:\n\nhoursByDate[дата] += часов\n\nПоказывает пики и спады нагрузки по дням.\n⚠️ Недоступно в matrix-формате.',
  },
  {
    id: 'dev-top-tickets',
    title: 'Топ тикетов по часам',
    description: 'Самые трудозатратные тикеты разработчика',
    icon: '🔥',
    category: 'tickets' as WidgetCategory,
    dataLevel: 'developer',
    component: DevTopTicketsBar,
    formula: 'Топ-10 тикетов разработчика по totalSpent:\n\nСортировка по убыванию totalSpent, берём первые 10.\n\ntotalSpent = часы из «Итого» (timesheet) или ячейки (matrix).',
  },
  {
    id: 'dev-estimate-donut',
    title: 'Точность оценок',
    description: 'Соотношение SP и фактических часов по тикетам',
    icon: '🎯',
    category: 'workload' as WidgetCategory,
    dataLevel: 'developer',
    component: DevEstimateDonut,
    formula: 'Сравнение SP и часов для тикетов с SP > 0 и часами > 0:\n\ntotalSP = Сумма(storyPoints)\ntotalHours = Сумма(totalSpent)\nratio = totalHours ÷ totalSP\n\nЗелёный сектор = оценено точно (|ratio| ≤ 0.15)\nКрасный = перерасход (ratio > 1.15)\nЖёлтый = недооценено (ratio < 0.85)',
  },
  {
    id: 'dev-estimate-overbudget',
    title: 'Худшие по перерасходу',
    description: 'Тикеты с наибольшим превышением часов над SP',
    icon: '⚠️',
    category: 'workload' as WidgetCategory,
    dataLevel: 'developer',
    component: DevEstimateOverBudget,
    formula: 'Топ-10 тикетов с наибольшим перерасходом:\n\noverflow = totalSpent − storyPoints\nСортировка по убыванию overflow\n\nПоказывает, где разработчик потратил больше всего «лишних» часов по сравнению с оценкой.',
  },
  {
    id: 'dev-all-tickets',
    title: 'Все задачи (SP vs часы)',
    description: 'Полная таблица тикетов: план, факт, дельта. Сортировка от недооценённых к переоценённым',
    icon: '📋',
    category: 'workload' as WidgetCategory,
    dataLevel: 'developer',
    component: DevAllTicketsTable,
    formula: 'Полная таблица всех тикетов разработчика с SP > 0:\n\nКолонки: Ключ | Описание | SP | Часы | Дельта = Часы − SP | Ratio\n\nRatio = Часы ÷ SP\n🔴 Красный: ratio > 1.15 — перерасход\n🟢 Зелёный: ratio < 0.85 — недооценённые ресурсы\n\nСортировка: от наибольшего перерасхода к недооценённым.',
  },
  {
    id: 'dev-debug-donut',
    title: 'Дебаг vs Фичи',
    description: 'Соотношение часов на дебаг, фичи, тест и прочее',
    icon: '🐞',
    category: 'workload' as WidgetCategory,
    dataLevel: 'developer',
    component: DevDebugDonut,
    formula: 'Часы разработчика классифицируются по типам:\n\n• 🐞 Debug — Теги: Debug/2xDebug, Статус: Отладка, Тип: Инцидент\n• ⭐ Feature — Тип: «Новая возможность»\n• 🧪 Test — по тегам/summary\n• 📦 Other — всё остальное\n\nПоказывает долю времени на правки vs разработку нового функционала.',
  },
]

/** Get widgets filtered by data level */
export function getWidgetsByLevel(
  level: 'developer' | 'team' | 'overview' | 'trends',
): WidgetDefinition[] {
  return WIDGET_REGISTRY.filter((w) => w.dataLevel === level)
}
