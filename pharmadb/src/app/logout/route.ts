// Route stub: the route lives in its feature. Delete this file when the feature is removed.
import { handleLogout } from "../../features/accounts/page.tsx";

export const POST = (request: Request) => handleLogout(request);
