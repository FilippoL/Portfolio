// a function, not a string: markdown has no template engine to expand one
module.exports = {
  layout: "layouts/project.njk",
  permalink: (data) => `/projects/${data.page.fileSlug}/`
};
