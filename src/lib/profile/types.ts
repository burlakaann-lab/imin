import type {
  Activity,
  Alcohol,
  Day,
  District,
  Format,
  Frequency,
  Gender,
  GroupSize,
  LanguageLevel,
  LookingFor,
  Matter,
  Reason,
  ReferralSource,
  Slot,
  SkillLevel,
  TimeInCity,
  Topic,
} from "@/config/taxonomy";
import type { Locale } from "@/config/app";

export type ProfileData = {
  locale: Locale;
  firstName: string | null;
  birthDate: string | null; // YYYY-MM-DD
  /** Профіль журі: вік не вказано й не показується, 18+ не перевіряємо. Ставить лише адміністратор. */
  isJury: boolean;
  gender: Gender | null;
  /** Основний район: перший з обраних. Лишається окремо, бо на ньому тримаються картки й вибірка. */
  district: District | null;
  /** До MAX_DISTRICTS районів, де людині зручно. */
  districts: District[];
  languages: { code: string; level: LanguageLevel }[];
  timeInCity: TimeInCity | null;
  reason: Reason | null;
  lookingFor: LookingFor[];
  activities: { key: Activity; level: SkillLevel | null }[];
  topics: Topic[];
  availability: { day: Day; slot: Slot }[];
  frequency: Frequency | null;
  groupSizes: GroupSize[];
  format: Format | null;
  styleCalm: number | null; // 0 = спокійно, 100 = активно
  styleSocial: number | null; // 0 = інтроверт, 100 = екстраверт
  stylePlan: number | null; // 0 = планую заздалегідь, 100 = спонтанно
  alcohol: Alcohol | null;
  alcoholComfortable: boolean | null;
  matters: Matter[];
  womenOnlyGroups: boolean;
  comfortConfirmed: boolean;
  about: string | null;
  idealEvening: string | null;
  photos: { id: string; position: number }[];
  referralSource: ReferralSource | null;
  referralOther: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  utmAdset: string | null;
  utmAd: string | null;
};

export const emptyProfile = (locale: Locale = "en"): ProfileData => ({
  locale,
  firstName: null,
  birthDate: null,
  isJury: false,
  gender: null,
  district: null,
  districts: [],
  languages: [],
  timeInCity: null,
  reason: null,
  lookingFor: [],
  activities: [],
  topics: [],
  availability: [],
  frequency: null,
  groupSizes: [],
  format: null,
  styleCalm: null,
  styleSocial: null,
  stylePlan: null,
  alcohol: null,
  alcoholComfortable: null,
  matters: [],
  womenOnlyGroups: false,
  comfortConfirmed: false,
  about: null,
  idealEvening: null,
  photos: [],
  referralSource: null,
  referralOther: null,
  utmSource: null,
  utmCampaign: null,
  utmAdset: null,
  utmAd: null,
});
