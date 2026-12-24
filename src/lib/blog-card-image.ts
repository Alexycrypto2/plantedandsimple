// Blog cards show a clean food photo, not the text-overlay hero.
// The hero collage with big count/keyword text stays inside the post
// (and on Pinterest Pins); cards use the first clean item photo from
// the article body, like competitor blog indexes.
export function blogCardImage(post: {
  featured_image_url: string | null;
  content?: string | null;
}): string | null {
  const hero = post.featured_image_url;
  const heroFile = hero ? hero.split("/").pop()?.split("?")[0] : null;
  const imgs = [...(post.content ?? "").matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map(
    (m) => m[1],
  );
  const clean = imgs.find((src) => {
    if (!src || src.startsWith("data:")) return false;
    const file = src.split("/").pop()?.split("?")[0];
    return file && file !== heroFile;
  });
  return clean ?? hero;
}
