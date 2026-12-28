const TEXTS = {
  401: "Please sign in again.",
  403: "You do not have access to this.",
  404: "This was not found.",
  413: "This is too large to send.",
  429: "Too many tries. Please wait a few minutes.",
};

// "Invalid email or password. (error 401)": the number tells us what went wrong when a visitor reports it.
// `ref` stands in the server's log next to the details. No status: the server was not reached.
export function errorText(status, body) {
  if (!status) return "Could not reach the server. Please check your connection and try again.";
  const text =
    body?.message ||
    TEXTS[status] ||
    (status >= 500 ? "Our server is not answering right now. Please try again in a minute." : "The server gave an unexpected answer.");
  return `${text} (error ${status}${body?.ref ? `, ref ${body.ref}` : ""})`;
}
