# Admin command center (planned split)

Status: placeholder. Staff and admin screens currently live in the Next.js app at `apps/web` (`/staff`, `/admin`). The matching API routes live in `apps/api`.

The target layout gives the admin command center its own app folder so customer web and staff tooling can change independently. Do not move the running staff pages here until that split is a dedicated, safe change.

Live fund movement and live execution stay unavailable to staff.
