// Интерфейс импортирует логику только отсюда.
export { analyze, compareOwn, fieldSalary, monthlyRent, type OwnSide } from './analyze';
export { askKeys } from './ask';
export { flushReports, sendOrQueue, sendReport, startReportSync, type ReportResult } from './send';
