import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { trackServer } from '@/lib/analytics.server';
import { requireUser } from '@/lib/auth.server';
import { capabilityJob, startCapability } from '@/lib/capabilities.server';
import {
  createIconInput,
  palettes,
  refineIconInput,
  styles,
} from '@/lib/icon-design';
import {
  archiveIcon,
  finishIcon,
  getIcon,
  listIcons,
  saveIcon,
} from '@/lib/icons.server';
import { PublicError } from '@/lib/public-error';

export const getMyIcons = createServerFn({ method: 'GET' }).handler(
  async () => {
    const user = await requireUser();
    return listIcons(user.id);
  }
);

export const iconsQueryOptions = queryOptions({
  queryKey: ['my-icons'],
  queryFn: () => getMyIcons(),
});

const framing =
  'Return one standalone square icon, centered with generous padding and a legible silhouette at small sizes. No text, labels, device mockup, watermark or secondary icons.';

export const createIcon = createServerFn({ method: 'POST' })
  .validator(createIconInput)
  .handler(async ({ data }) => {
    const user = await requireUser();
    const prompt = `Art-direct a finished custom icon. Design brief: ${data.prompt}\nVisual treatment: ${styles[data.style]}.\nPalette direction: ${palettes[data.palette]}.\n${framing}`;
    const job = await startCapability(
      'text_to_image@2',
      {
        prompt,
        image_size: 'square_hd',
        output_format: 'png',
      },
      { userId: user.id }
    );
    return saveIcon({
      userId: user.id,
      title:
        data.prompt.length > 70 ? `${data.prompt.slice(0, 69)}…` : data.prompt,
      prompt: data.prompt,
      style: data.style,
      palette: data.palette,
      jobId: job.job_id,
    });
  });

export const refineIcon = createServerFn({ method: 'POST' })
  .validator(refineIconInput)
  .handler(async ({ data }) => {
    const user = await requireUser();
    const source = data.source;
    const parent =
      source.kind === 'icon' ? await getIcon(user.id, source.id) : null;
    const reference =
      source.kind === 'upload' ? source.fileId : parent?.imageUrl;
    if (!reference)
      throw new PublicError(
        'Wait until the original icon is ready before refining it.'
      );
    const prompt = `Refine the supplied icon as a new version. Requested change: ${data.prompt}\nKeep its recognizable subject, layout, colors and visual treatment unless the requested change calls for altering them. Make the smallest set of changes needed. ${framing}`;
    const job = await startCapability(
      'image_edit@1',
      {
        prompt,
        image_urls: [reference],
        output_format: 'png',
      },
      { userId: user.id }
    );
    return saveIcon({
      userId: user.id,
      title: parent?.title ?? 'Refined upload',
      prompt: data.prompt,
      style: parent?.style ?? 'Custom',
      palette: parent?.palette ?? 'Auto',
      parentId: parent?.id,
      jobId: job.job_id,
    });
  });

const idInput = z.object({ id: z.number().int().positive() });

export const completeIcon = createServerFn({ method: 'POST' })
  .validator(idInput)
  .handler(async ({ data }) => {
    const user = await requireUser();
    const icon = await getIcon(user.id, data.id);
    if (icon.status !== 'pending') return icon;
    const job = await capabilityJob(icon.jobId, { userId: user.id });
    if (job.status === 'pending') return icon;
    const output = job.outputs?.image_url ?? job.url;
    const parsed = z.url({ protocol: /^https$/ }).safeParse(output);
    const next = await finishIcon(
      user.id,
      icon.id,
      job.status === 'done' && parsed.success ? parsed.data : null
    );
    if (next?.status === 'done') {
      const props = { style: next.style, prompt_length: next.prompt.length };
      // The job record itself tells us whether it was a refinement, including uploads.
      await trackServer(
        user.id,
        next.parentId || next.title === 'Refined upload'
          ? 'icon_refined'
          : 'icon_generated',
        props
      );
    }
    return next ?? getIcon(user.id, icon.id);
  });

export const removeIcon = createServerFn({ method: 'POST' })
  .validator(idInput)
  .handler(async ({ data }) => {
    const user = await requireUser();
    return archiveIcon(user.id, data.id);
  });
