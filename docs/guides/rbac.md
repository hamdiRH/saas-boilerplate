# Roles & permissions (RBAC)

Organization roles and permissions are defined once in `src/libs/permissions.ts`. The Better Auth organization plugin enforces them on the server; client-side checks only mirror those rules.

| Permission                                | owner | admin | member |
| ----------------------------------------- | :---: | :---: | :----: |
| `organization:update`                     |  Yes  |  Yes  |   —    |
| `organization:delete`                     |  Yes  |   —   |   —    |
| `member:create` (invite/add)              |  Yes  |  Yes  |   —    |
| `member:update` (change role)             |  Yes  |  Yes  |   —    |
| `member:delete` (remove)                  |  Yes  |  Yes  |   —    |
| `invitation:create` / `invitation:cancel` |  Yes  |  Yes  |   —    |
| `project:create` / `read` / `update`      |  Yes  |  Yes  |  Yes   |
| `project:delete`                          |  Yes  |  Yes  |   —    |

## Additional organization rules

The rules in `src/libs/org-members.ts` are separate from the permission matrix:

- An organization always keeps at least one owner.
- Admins manage only plain members; only owners manage owners and admins.
- Owners are never assigned by invitation or role change; ownership transfer is the only supported way to change owners.

## Platform role

`user.role` (`user` or `admin`) is a platform role for the admin console. It is unrelated to organization roles.

## Adding a permission

1. Add the action to `statements` in `src/libs/permissions.ts`, then grant it to the appropriate roles.
2. Update the permission tests.
3. Enforce it on the server with `withOrgPermission` for Server Actions or `requirePagePermission` for pages.
4. Mirror it in the UI with `<Can>`. Hiding UI is not a security boundary.
