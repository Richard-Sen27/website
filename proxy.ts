/**
 * Stamps the request pathname onto a header so Server Components can resolve
 * the current copy-ink scope.
 */
export { copyInkProxy as proxy } from "copy-ink/middleware";

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|webp|svg|ico|xml|txt|m4a)$).*)"],
};
