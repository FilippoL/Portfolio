const fontWeights = {
  "sofia-sans-condensed": ["400-normal", "500-normal", "700-normal"],
  "ibm-plex-mono": ["400-normal", "400-italic", "500-normal", "700-normal"]
};

// FNV-1a: same slug always gives the same generated cover
const slugHash = (slug) => {
  let h = 0x811c9dc5;
  for (const c of String(slug)) h = Math.imul(h ^ c.codePointAt(0), 0x01000193);
  return h >>> 0;
};

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("images");
  eleventyConfig.addPassthroughCopy("Curriculum/**/*.pdf");
  eleventyConfig.addPassthroughCopy("Projects");
  // the browser games: served as they are, listed by play.njk
  eleventyConfig.addPassthroughCopy("play");
  eleventyConfig.addPassthroughCopy("CNAME");

  for (const [family, weights] of Object.entries(fontWeights)) {
    for (const subset of ["latin", "latin-ext"]) {
      for (const weight of weights) {
        const file = `${family}-${subset}-${weight}.woff2`;
        eleventyConfig.addPassthroughCopy({
          [`node_modules/@fontsource/${family}/files/${file}`]: `assets/fonts/${file}`
        });
      }
    }
  }

  eleventyConfig.addFilter("dump", (value) => JSON.stringify(value));
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return new Date(dateObj).toLocaleDateString("en-GB", { year: "numeric", month: "long", timeZone: "UTC" });
  });
  eleventyConfig.addFilter("isoDate", (dateObj) => new Date(dateObj).toISOString().slice(0, 10));
  eleventyConfig.addFilter("slugHash", slugHash);
  eleventyConfig.addFilter("isoDateTime", (iso) => new Date(iso).toLocaleString("en-GB"));
  eleventyConfig.addFilter("contributionBucket", (count) => {
    if (count <= 0) return 0;
    if (count <= 2) return 1;
    if (count <= 4) return 2;
    if (count <= 7) return 3;
    return 4;
  });

  const newestFirst = (glob) => (collectionApi) =>
    collectionApi.getFilteredByGlob(glob).sort((a, b) => b.date - a.date);
  eleventyConfig.addCollection("articles", newestFirst("articles/posts/*.md"));
  eleventyConfig.addCollection("work", newestFirst("work/*.md"));

  return {
    dir: {
      input: ".",
      output: "_site",
      includes: "_includes",
      data: "_data"
    },
    templateFormats: ["njk", "md"],
    htmlTemplateEngine: "njk",
    // posts quote code containing {{ }}, so markdown is not run through njk
    markdownTemplateEngine: false
  };
};
