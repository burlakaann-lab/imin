/** Сторінки з чатом: тут нижня панель ховається жестом вниз і повертається жестом вгору. */
export const isChatPath = (pathname: string) =>
  /^\/requests\/[^/]+$/.test(pathname) ||
  (/^\/communities\/[^/]+$/.test(pathname) && pathname !== "/communities/new");
