import { Link } from '@tanstack/react-router';
import { AuthFlow } from '@/components/auth-flow';
import { Reveal } from '@/components/reveal';

export function AuthPoster({
  start,
  next,
}: {
  start: 'sign-in' | 'sign-up';
  next?: string;
}) {
  return (
    <main className="grid flex-1 items-stretch md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="row-start-2 flex items-center justify-center px-6 py-9 md:row-start-1 md:px-10">
        <Reveal className="w-full max-w-md">
          <AuthFlow
            start={start}
            next={next}
            entry="full"
            google="first"
            labels="shown"
            align="start"
            title="Your icon studio"
            signUpTitle="Make icons your own"
            headingClassName="font-heading text-poster-title font-medium tracking-tight text-balance"
            description="Sign in to see your icons and pick up where you left off."
            aside={
              <Link to="/" className="text-primary hover:underline">
                Browse the studio
              </Link>
            }
          />
        </Reveal>
      </div>
      <div className="relative row-start-1 min-h-40 overflow-hidden md:col-start-2 md:min-h-[680px]">
        <img
          src="/images/auth-icon-press.webp"
          width={896}
          height={1200}
          alt="A typesetter’s tray of sculpted terracotta, blue glass and amber glyphs"
          className="absolute inset-0 size-full object-cover object-center"
        />
      </div>
    </main>
  );
}
