export type Poll = { question: string; options: string[] };

/** Те, що повідомлення має понад текст: фото, відповідь на інше повідомлення, опитування. */
export type MessageExtras = {
  imageType?: string | null;
  replyTo?: string | null;
  poll?: Poll | null;
};

/** Картка події, яку показуємо в чаті замість посилання. */
export type EventPreview = {
  id: string;
  title: string;
  activity: string;
  whenLabel: string;
  venueName: string;
};

export type ThreadMessage = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string; // ISO
} & MessageExtras;

/** Усе, що потрібно для малювання чату. Голоси: id повідомлення, id людини, номер варіанта. */
export type ThreadSnapshot = {
  messages: ThreadMessage[];
  reads: Record<string, string>; // id людини, коли востаннє відкривала чат
  votes: Record<string, Record<string, number>>;
  /** id повідомлення, емоджі, хто поставив. */
  reactions: Record<string, Record<string, string[]>>;
  /** Події, на які є посилання в повідомленнях. Є лише в чатах спільнот. */
  events?: Record<string, EventPreview>;
};

export type ThreadResult = ({ ok: true } & ThreadSnapshot) | { ok: false };

export type ChatScope = "community" | "request";

export type ChatImage = { bytes: Uint8Array; contentType: string };
