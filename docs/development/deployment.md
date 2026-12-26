# Deployment

Vercel builds this repository and hosts Pixelhawk at <https://pixelhawk.goeb.info/>.

| Push to          | Result                                              |
| ---------------- | --------------------------------------------------- |
| `main`           | The live site is updated.                           |
| Any other branch | A preview with its own address, linked from the PR. |

The live site and the previews are open to anyone, without signing in.

GitHub Actions runs the tests, not the deployment, and Vercel doesn't wait for them. Merge only when they have passed.

## Configuration

`vercel.json` answers every address with the same page, which then reads the address.

These settings are in the Vercel project, not in this repository:

- **Git LFS is on.** Without it, the build gets placeholders instead of the screenshots.
- **Vercel Authentication is off**, so that anyone can open a preview.
- **Git Fork Protection is on.** A pull request from a fork is built only after someone on the Vercel team allows it.
- **The domain.** Its DNS records are in Cloudflare: a `pixelhawk` CNAME that points to Vercel, and a `_vercel` TXT that proves who owns the domain.

## Signing in

Signing in needs a GitHub App, and these environment variables in the Vercel project, for Production only. They take effect with the next deployment.

| Variable                | Value                                                             |
| ----------------------- | ----------------------------------------------------------------- |
| `VITE_GITHUB_CLIENT_ID` | The app's client ID                                               |
| `VITE_GITHUB_APP`       | The app's name in its address, `github.com/apps/<name>`           |
| `GITHUB_CLIENT_SECRET`  | A client secret of the app, marked as sensitive. The only secret. |

The app's settings at GitHub:

| Setting         | Value                                          |
| --------------- | ---------------------------------------------- |
| Callback URL    | `https://pixelhawk.goeb.info/api/session`      |
| Setup URL       | `https://pixelhawk.goeb.info/`                 |
| Expiring tokens | On                                             |
| Webhook         | Off                                            |
| Permissions     | Contents: read. Pull requests: read and write. |

Previews can't sign in: GitHub returns people only to the callback URL.
