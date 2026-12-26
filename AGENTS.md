# Agent guidelines

## Pull requests

Pixelhawk reviews its own screenshots. So every pull request description links to that pull request in two builds of Pixelhawk:

```markdown
**Review the screenshots:** [main build](https://pixelhawk.goeb.info/SebastianGoeb/pixelhawk/pull/<number>) · [this branch's build](https://<preview host>/SebastianGoeb/pixelhawk/pull/<number>)
```

- Put the line first below the `---`. The number exists only once the pull request is open, so add the line right after opening it.
- Take the preview host from the "Preview" link in Vercel's comment on the pull request. It stays the same for later pushes to the branch.
- Without changed screenshots there is nothing to swipe through. Keep the line and say so next to it.
