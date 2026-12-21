import { and, desc, eq, isNull } from 'drizzle-orm';
import { icons } from '@/db/schema';
import { db } from '@/lib/db.server';
import { PublicError } from '@/lib/public-error';

const fields = {
  id: icons.id,
  title: icons.title,
  prompt: icons.prompt,
  style: icons.style,
  palette: icons.palette,
  parentId: icons.parentId,
  jobId: icons.jobId,
  status: icons.status,
  imageUrl: icons.imageUrl,
};

export type IconVersion = Pick<typeof icons.$inferSelect, keyof typeof fields>;

const visible = (userId: string) =>
  and(eq(icons.userId, userId), isNull(icons.archivedAt));

export function listIcons(userId: string) {
  return db()
    .select(fields)
    .from(icons)
    .where(visible(userId))
    .orderBy(desc(icons.createdAt), desc(icons.id));
}

export async function getIcon(userId: string, id: number) {
  const [icon] = await db()
    .select(fields)
    .from(icons)
    .where(and(visible(userId), eq(icons.id, id)));
  if (!icon) throw new PublicError('This icon is no longer in your library.');
  return icon;
}

export async function saveIcon(icon: typeof icons.$inferInsert) {
  const [row] = await db().insert(icons).values(icon).returning(fields);
  if (!row) throw new PublicError('Could not save your icon. Try again.');
  return row;
}

export async function finishIcon(
  userId: string,
  id: number,
  imageUrl: string | null
) {
  const [row] = await db()
    .update(icons)
    .set({ imageUrl, status: imageUrl ? 'done' : 'failed' })
    .where(and(visible(userId), eq(icons.id, id), eq(icons.status, 'pending')))
    .returning(fields);
  return row;
}

export async function archiveIcon(userId: string, id: number) {
  const [row] = await db()
    .update(icons)
    .set({ archivedAt: new Date() })
    .where(and(visible(userId), eq(icons.id, id)))
    .returning({ id: icons.id });
  if (!row) throw new PublicError('This icon is no longer in your library.');
  return row;
}
