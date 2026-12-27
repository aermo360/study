/** Adres powrotu po zalogowaniu: tylko strony tej aplikacji, które mają sens po logowaniu. Wszystko inne prowadzi do panelu. */
export function safeNext(value: unknown): string {
  return typeof value === "string" && value.length < 500 && /^\/(panel|symulator|s)([/?#]|$)[^\\\s]*$/.test(value) ? value : "/panel";
}
