import { createFileRoute } from '@tanstack/react-router';
import { AuthPoster } from '@/components/studio/auth-poster';

export const Route = createFileRoute('/sign-up')({
  validateSearch: (search) => ({
    next: typeof search.next === 'string' ? search.next : undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Sign up | Glyphroom' },
      {
        name: 'description',
        content:
          'Open a Glyphroom account to design custom icons in a range of styles, save versions, and refine them with written instructions.',
      },
    ],
  }),
  component: SignUp,
});

function SignUp() {
  return <AuthPoster start="sign-up" next={Route.useSearch().next} />;
}
