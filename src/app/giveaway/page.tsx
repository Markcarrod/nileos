import { redirect } from "next/navigation";

export default function LegacyGiveawayRedirect() {
  redirect("/collection");
}
