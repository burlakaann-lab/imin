import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { ChatView } from "@/components/chat/chat-view";
import { requireOnboarded } from "@/lib/profile/guard";
import { otherParty } from "@/lib/social/rules";
import { getSocialStore } from "@/lib/social/store";

export default async function ChatPage(props: PageProps<"/requests/[id]">) {
  const { user } = await requireOnboarded();
  const { id } = await props.params;
  const social = await getSocialStore();
  const request = await social.getRequest(user.id, id);
  if (!request || request.status !== "accepted") notFound();
  const t = await getTranslations("chat");
  const other = await social.profileOf(otherParty(request, user.id));

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <Link
          href="/requests"
          aria-label={t("back")}
          className="border-border rounded-full border p-2"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-display text-2xl font-extrabold">{other?.firstName ?? "?"}</h1>
      </header>
      <ChatView requestId={id} meId={user.id} initial={await social.messages(user.id, id)} />
    </div>
  );
}
