// Контракт между логикой и интерфейсом. Меняем только по согласию обоих.

export type Lang = 'kk' | 'ru';

/** Главная причина, по которой студент не хочет оставаться в Семее. */
export type ReasonId = 'growth' | 'jobs' | 'salary' | 'bigCity' | 'infrastructure';

export type FieldId = 'it' | 'health' | 'education' | 'engineering';

/**
 * Как он будет жить после учёбы: снимать один или вдвоём.
 * Общежития здесь нет: оно заканчивается вместе с учёбой.
 */
export type Housing = 'rent' | 'shared';

export interface Answers {
  reason: ReasonId;
  field: FieldId;
  housing: Housing;
}

// ---------- Данные (src/data) ----------

export interface Source {
  isTest: boolean;
  label: string;
  /** Дата среза, ГГГГ-ММ-ДД. */
  date: string;
  url?: string;
}

export interface Place {
  nameKey: string;
  population: number;
  /** Аренда однокомнатной квартиры, тенге в месяц. */
  rent: number;
  source: Source;
}

export interface PathSide {
  /** Медиана по открытым вакансиям, тенге в месяц. null: меньше трёх вакансий с зарплатой. */
  salary: number | null;
  /** Сколько вакансий открыто, вместе с теми, где зарплата не указана. */
  vacancies: number;
}

export interface CareerPath {
  id: string;
  titleKey: string;
  field: FieldId;
  /** null: данных нет, и мы честно это показываем. */
  home: PathSide | null;
  city: PathSide | null;
  source: Source;
}

export interface Mentor {
  id: string;
  titleKey: string;
  field: FieldId;
  /** О каких причинах человек может рассказать из своего опыта. */
  reasons: ReasonId[];
  /** Организация проверена командой. Без этого наставник не показывается. */
  verified: boolean;
  isTest: boolean;
}

/** Групповая встреча, которую наставник подтвердил заранее. */
export interface Slot {
  id: string;
  mentorId: string;
  startsAt: string;
  minutes: number;
}

export interface Dataset {
  /** home: Семей, city: Астана. */
  home: Place;
  city: Place;
  paths: CareerPath[];
  mentors: Mentor[];
  slots: Slot[];
}

// ---------- Результаты (src/logic) ----------

/**
 * Нейтральные вердикты: продукт не уговаривает остаться.
 * askPerson: цифрами не проверить, нужен разговор.
 */
export type Verdict = 'homeStronger' | 'close' | 'cityStronger' | 'askPerson' | 'noData';

export interface ReasonCheck {
  reason: ReasonId;
  verdict: Verdict;
  /** Значения, которые сравнивали. null, если сравнить нечего. */
  home: number | null;
  city: number | null;
  /** От -1 до 1 и дальше: больше нуля значит «большой город сильнее». */
  gap: number | null;
}

export interface PathResult {
  path: CareerPath;
  /** Сколько остаётся в месяц после аренды. */
  homeLeft: number | null;
  cityLeft: number | null;
}

export interface Analysis {
  paths: PathResult[];
  /** Проверка причины, которую выбрал сам студент. */
  main: ReasonCheck;
  /** Довод за переезд, который данные поддерживают слабее всего. */
  weakest: ReasonCheck | null;
}

export type MatchReason = 'sameReason' | 'sameField';

export interface MentorMatch {
  mentor: Mentor;
  slots: Slot[];
  score: number;
  why: MatchReason[];
}

/** Всё, что уходит наставнику. Персональных данных здесь быть не должно. */
export interface Booking {
  code: string;
  mentorId: string;
  slotId: string;
  questionKey: string;
  lang: Lang;
}

export type ReportKind = 'unsafe' | 'rude' | 'noShow' | 'other';

/** Жалоба на встречу. Код необязателен: пожаловаться можно и без записи. */
export interface Report {
  kind: ReportKind;
  code?: string;
}

/**
 * sent: сообщение дошло до чата координатора.
 * rejected: повтор не поможет, нужно выбрать другое время.
 * failed: сеть или сервер, можно нажать ещё раз.
 */
export type SendResult = 'sent' | 'rejected' | 'failed';
