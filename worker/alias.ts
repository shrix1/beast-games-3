export default {
  fetch(request: Request): Response {
    const { pathname, search } = new URL(request.url);
    return Response.redirect(`https://beastgames3.shrix1.com${pathname}${search}`, 301);
  },
};
