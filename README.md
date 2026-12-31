# Create Branch GitHub Action

This action creates a new branch with the same commit reference as the branch it is being ran on, or your chosen reference when specified.

## Inputs

### `branch`

**Optional** The name of the branch to create. Default `"release-candidate"`. If your branch conains forward slashes (`/`) use the full branch reference. Instead of `/long/branch/name` use `refs/heads/long/branch/name`. It's an issue with the GitHub API https://gist.github.com/jasonrudolph/10727108

### `repository`

**Optional** The repository to create the branch in, in `owner/repo` format. Defaults to the current repository (`github.repository`). `GITHUB_TOKEN` must have write access to it. Note that `sha` still defaults to the current workflow's `github.sha`, so pass `sha` explicitly when targeting another repository.

### `sha`

**Optional** The SHA1 value for the branch reference. Defaults to `github.sha` — the commit that triggered the workflow.

> **Multi-job workflows:** `github.sha` is fixed at workflow start and does **not** update if an earlier job pushes new commits. If a prior job has pushed commits that the new branch should include, capture the resulting SHA as a job output and pass it here explicitly. For example:
>
> ```yaml
> jobs:
>   push-changes:
>     runs-on: ubuntu-latest
>     outputs:
>       new_sha: ${{ steps.push.outputs.sha }}
>     steps:
>       - uses: actions/checkout@v4
>       # ... make changes and push ...
>       - id: push
>         run: echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
>
>   create-branch:
>     needs: push-changes
>     runs-on: ubuntu-latest
>     steps:
>       - uses: peterjgrainger/action-create-branch@v4
>         env:
>           GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
>         with:
>           branch: 'my-new-branch'
>           sha: ${{ needs.push-changes.outputs.new_sha }}
> ```

## Outputs

### `created` 

Boolean value representing whether or not a new branch was created.

## Example usage

```
uses: peterjgrainger/action-create-branch@v2.2.0
env:
  GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
with:
  branch: 'release-notes'
  sha: '${{ github.event.pull_request.head.sha }}'
```
