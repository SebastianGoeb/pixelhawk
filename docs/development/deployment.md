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
