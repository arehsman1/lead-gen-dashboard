import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Second, independent auth check in this layout's own server-side data
  // path — deliberately not relying on middleware alone. Next.js has had
  // more than one real middleware-bypass CVE (crafted requests skipping
  // middleware entirely under certain build configs), so the official
  // guidance is to also enforce authorization here, where the check runs
  // as part of actually rendering the page rather than a separate layer
  // a crafted request might route around.
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-bg-soft">
      <Sidebar />
      <main className="pt-14 md:pl-64 md:pt-0">
        <div className="mx-auto max-w-6xl px-6 py-8 sm:px-10">{children}</div>
      </main>
    </div>
  );
}
