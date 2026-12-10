import { LoginForm } from "./LoginForm";

export const metadata = { title: "Logowanie · Study" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-16">
      <div className="rise w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="font-display text-3xl">
            Study<span className="text-accent">.</span>
          </div>
          <p className="mt-2 text-sm text-muted">Prezentacje i zajęcia · WSB · DSW · PWr · UO</p>
        </div>
        <div className="card p-6 sm:p-8">
          <LoginForm next={next} />
        </div>
      </div>
    </main>
  );
}
