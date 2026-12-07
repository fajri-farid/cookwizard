export const loginDestinationCookie = "cookwizard-login-destination";

export function afterLogin(value: unknown) {
  switch (value) {
    case "/":
    case "/my-recipe":
    case "/profile":
      return value;
    default:
      return "/generate-resep";
  }
}
