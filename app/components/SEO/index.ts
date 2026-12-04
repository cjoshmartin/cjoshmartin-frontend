const sitename = "Josh Martin\'s Website";
const defaultImg = "https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1170&q=80"

/**
 * Meta description of the home page, and of every page without its own (flex pages with an empty
 * SEO description). The Studio shows it in the empty SEO description field, from its own copy in
 * studio/lib/seo-defaults.ts: studio/test/seo-defaults.test.ts checks that the two match.
 */
const defaultDescription = 'This website showcase the work of Josh Martin. A Chicago based (freelance) programmer who can create your next mobile app, web application or embedded project'

// eslint-disable-next-line import/no-anonymous-default-export
export default {sitename, defaultImg, defaultDescription};
