import { Compass, CalendarDays, MessageCircle, Users, User } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/discover", key: "discover", icon: Compass },
  { href: "/events", key: "events", icon: CalendarDays },
  { href: "/requests", key: "requests", icon: MessageCircle },
  { href: "/communities", key: "communities", icon: Users },
  { href: "/me", key: "me", icon: User },
] as const;
