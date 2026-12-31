import { previewPosts } from "../src/lib/social/run";
import { SOCIAL_CHANNELS } from "../src/lib/social/types";

const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const limit = limitArg ? Number.parseInt(limitArg.slice("--limit=".length), 10) : 3;

const preview = previewPosts(Number.isFinite(limit) && limit > 0 ? limit : 3);

for (const channel of SOCIAL_CHANNELS) {
  console.log(`\n=== ${channel} ===`);
  const posts = preview[channel];
  if (!posts.length) {
    console.log("No qualifying posts.");
    continue;
  }
  posts.forEach((post, index) => {
    console.log(`\n[${index + 1}] ${post.campaignId} ${post.vertical}`);
    console.log(`url: ${post.url}`);
    if (post.title) console.log(`title: ${post.title}`);
    console.log(post.text);
    if (post.blueskyFacets?.length) {
      console.log(`facets: ${JSON.stringify(post.blueskyFacets)}`);
    }
    console.log(`image: ${post.imageUrl}`);
    console.log(`chars: ${post.text.length}`);
  });
}
