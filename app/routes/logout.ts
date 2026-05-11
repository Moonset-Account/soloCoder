import type { ActionFunctionArgs } from "react-router";
import { destroyUserSession } from "~/lib/auth.server";

export async function action({ request }: ActionFunctionArgs) {
  return destroyUserSession(request);
}
