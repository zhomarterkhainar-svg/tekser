// Контракт между логикой и интерфейсом. Меняем только по согласию обоих.

export type Lang = 'kk' | 'ru';

/** Почему школьник не планирует возвращаться. */
export type ReasonId = 'growth' | 'jobs' | 'salary' | 'bigCity' | 'infrastructure';

export type FieldId = 'it' | 'health' | 'education' | 'engineering';

/** Где он будет жить, если вернётся: у семьи аренды нет. */
export type HomeHousing = 'family' | 'rent';

export interface Answers {
  reason: ReasonId;
  field: FieldId;
  homeHousing: HomeHousing;
}

// ---------- Данные (src/data) ----------

export interface Source {
  isTest: boolean;
  label: string;
  /** Дата среза, ГГГГ-ММ-ДД. */
  date: string;
  url?: string;
}

/** Тенге в месяц. */
export interface LivingCosts {
  rent: number;
  food: number;
  transport: number;
  other: number;
}

export interface Place {
  nameKey: string;
  population: number;
  costs: LivingCosts;
  source: Source;
}

export interface PathSide {
  salaryStart: number;
  /** Зарплата примерно через 5 лет работы. */
  salaryExperienced: number;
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

/** Групповая онлайн-встреча, которую наставник подтвердил заранее. */
export interface Slot {
  id: string;
  mentorId: string;
  startsAt: string;
  minutes: number;
}

export interface Dataset {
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
  /** Сколько остаётся в месяц после расходов в начале карьеры. */
  homeLeft: number | null;
  cityLeft: number | null;
}

export interface Analysis {
  paths: PathResult[];
  /** Проверка причины, которую выбрал сам школьник. */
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
