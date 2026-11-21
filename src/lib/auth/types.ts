export type CurrentUser = {
  id: string;
  email: string | null;
  phone: string | null;
  emailConfirmed: boolean;
  phoneConfirmed: boolean;
  mock: boolean;
};

/** Стан форм входу. error і notice — ключі повідомлень у messages/*.json (розділ auth). */
export type AuthState = {
  error?: string;
  notice?: string;
  step?: "code";
  phone?: string;
  email?: string;
};
