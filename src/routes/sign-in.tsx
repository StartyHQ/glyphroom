import { createFileRoute } from '@tanstack/react-router';
import { AuthPoster } from '@/components/studio/auth-poster';

export const Route = createFileRoute('/sign-in')({
  validateSearch: (search) => ({
    next: typeof search.next === 'string' ? search.next : undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Sign in | Glyphroom' },
      {
        name: 'description',
        content:
          'Sign in to Glyphroom to create original icons, revisit your icon library, and refine your designs without losing earlier versions.',
      },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  return <AuthPoster start="sign-in" next={Route.useSearch().next} />;
}
