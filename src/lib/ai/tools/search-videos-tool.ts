import { tool } from 'ai';
import { z } from 'zod';
import { retrieveRelatedVideos } from '@/lib/actions/video-actions';

// Short demo clips (hot-gun/heat-gun/seal-gun sealing, hand-sealing,
// flat-bottom/gallon-shaped/transparent pouches, shrink wrap, tea-bag
// packaging, choosing the right pouch/bottle/container for a product,
// etc., across garri, palm oil, beans flour, poundo yam, smoked fish,
// zobo, hibiscus tea, kuli kuli/snacks) from the course's curated video
// library (video_media, migration 0023) -- shown as a real inline player
// in the chat, not described in text. A how-to packaging *technique* or
// *material choice* is exactly the kind of thing a 30-second clip teaches
// better than a paragraph, same reasoning as searchMedia for reference
// photos, just for a hands-on process instead of a finished look. Not a
// fit for a measuring/weighing/arithmetic step -- nothing in this library
// is about that, text alone is enough there.
export function createSearchVideosTool() {
  return tool({
    description: `Show a real demo video when the conversation is about
      how to physically seal/package something -- heat gun, seal gun,
      hand sealer, shrink-wrapping -- or which pouch/bottle/tea-bag
      material actually suits a product, instead of only describing it in
      text. Not for what finished packaging looks like (searchMedia's
      job), and not for a measuring/weighing/arithmetic step (plain text
      is enough there, this library doesn't cover it). For how a
      packaging technique or material choice is actually done.`,
    inputSchema: z.object({
      query: z.string().describe(
        `A clear, self-contained restatement of the technique or product
          in question, e.g. "sealing kuli kuli with a heat gun" or "which
          pouch suits palm oil". Resolve from the conversation if the
          latest message doesn't repeat it.`
      ),
    }),
    execute: async ({ query }) => {
      console.log('[mentor] searchVideos call:', { query });
      try {
        const videos = await retrieveRelatedVideos(query);
        if (videos.length === 0) {
          return {
            videos: [],
            note: `No reference video found for "${query}" -- continue with text alone, don't mention the search.`,
          };
        }
        return { videos };
      } catch (err) {
        console.error('[mentor] searchVideos tool failed:', err);
        return {
          videos: [],
          note: "The video library lookup failed right now -- continue without a video, don't mention the failure.",
        };
      }
    },
  });
}
