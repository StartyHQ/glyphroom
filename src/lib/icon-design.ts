import { z } from 'zod';

export const styles = {
  '3D glass':
    'sculpted translucent glass, clear edges, subtle caustics and a strong silhouette',
  Clay: 'soft tactile clay, rounded shapes, matte surface and soft studio shading',
  Outline:
    'clean monoline strokes with consistent weight and no unnecessary detail',
  Isometric:
    'crisp isometric perspective, simplified volumes and a limited set of materials',
  'Pixel art':
    'a deliberate retro sprite, stepped edges and a tightly limited palette',
  'Flat vector':
    'bold flat geometric shapes, hard edges and no shading; raster artwork with a vector look',
  'Ink sketch': 'expressive hand-drawn ink strokes with clean negative space',
  Metallic:
    'polished metal with restrained reflections and a clean, machined silhouette',
  Custom: 'follow the art direction in the description',
} as const;

export const palettes = {
  Auto: 'choose a coherent palette appropriate to the brief',
  Monochrome: 'one hue with restrained value contrast',
  Warm: 'pick from rust, amber, terracotta and cream',
  Cool: 'pick from blue, teal and icy neutrals',
  Vibrant: 'saturated contrasting colors used deliberately',
  Pastel: 'soft pastel hues with sufficient contrast for legibility',
} as const;

export const createIconInput = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Describe your icon in at least three characters.')
    .max(600),
  style: z.custom<DesignStyle>(
    (value) => typeof value === 'string' && Object.hasOwn(styles, value),
    'Choose a visual style.'
  ),
  palette: z.custom<DesignPalette>(
    (value) => typeof value === 'string' && Object.hasOwn(palettes, value),
    'Choose a palette.'
  ),
});

export const refineIconInput = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Describe the change in at least three characters.')
    .max(600),
  source: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('icon'), id: z.number().int().positive() }),
    z.object({
      kind: z.literal('upload'),
      fileId: z.string().regex(/^file_[A-Za-z0-9_-]{22}$/),
    }),
  ]),
});

export type DesignStyle = keyof typeof styles;
export type DesignPalette = keyof typeof palettes;
export type CreateIconInput = z.infer<typeof createIconInput>;
export type RefineIconInput = z.infer<typeof refineIconInput>;

export const examples = [
  {
    id: 'orbital',
    title: 'Orbital',
    style: '3D glass',
    prompt:
      'An icy-blue glass orbital ring for a space app, on a deep navy background',
    alt: 'Translucent blue orbital ring on a navy backdrop',
  },
  {
    id: 'citrus',
    title: 'Citrus Club',
    style: 'Clay',
    prompt:
      'A mandarin with a leaf and a small orange slice, in playful soft clay',
    alt: 'Clay mandarin and orange slice on peach',
  },
  {
    id: 'waypoint',
    title: 'Waypoint',
    style: 'Outline',
    prompt:
      'An ivory monoline drafting compass icon on a dark petrol teal background',
    alt: 'Ivory line drawing of a compass on petrol teal',
  },
  {
    id: 'terrarium',
    title: 'Terrarium',
    style: 'Isometric',
    prompt:
      'A miniature glass terrarium with trees and moss on a soft sage background',
    alt: 'Isometric glass cube filled with moss and miniature trees',
  },
  {
    id: 'arcade',
    title: 'Arcade Days',
    style: 'Pixel art',
    prompt:
      'A retro lavender arcade joystick with a red knob on a dark plum background',
    alt: 'Pixel-art arcade joystick with a red knob',
  },
  {
    id: 'bloom',
    title: 'Paper Bloom',
    style: 'Flat vector',
    prompt:
      'A bold vermilion Bauhaus flower with a circular cutout on butter-yellow paper',
    alt: 'Flat geometric red flower on a butter-yellow background',
  },
] as const;
