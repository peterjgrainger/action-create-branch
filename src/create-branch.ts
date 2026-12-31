import { Context } from '@actions/github/lib/context';

export async function createBranch(getOctokit: any, context: Context, branch: string, sha?: string, repository?: string) {
  const toolkit = getOctokit(githubToken());
  // Sometimes branch might come in with refs/heads already
  branch = branch.replace('refs/heads/', '');
  const ref = `refs/heads/${branch}`;

  let repo = context.repo;
  if (repository) {
    const [owner, name, ...rest] = repository.split('/');
    if (!owner || !name || rest.length) {
      throw new Error(`Invalid repository '${repository}', expected the format owner/repo`);
    }
    repo = { owner, repo: name };
  }

  // Call the GitHub create-ref API directly. A pre-check via getBranch is
  // unreliable because GitHub transparently redirects reads for a renamed
  // branch to its new name (see #397), which made the action silently skip
  // creation. The API itself is the source of truth: a 201 means created,
  // a 422 "Reference already exists" means the branch is already there.
  try {
    const resp = await toolkit.rest.git.createRef({
      ref,
      sha: sha || context.sha,
      ...repo,
    });
    return resp?.data?.ref === ref;
  } catch (error: any) {
    if (error.status === 422 && /already exists/i.test(error.message ?? '')) {
      return false;
    }
    throw error;
  }
}

function githubToken(): string {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw ReferenceError('No token defined in the environment variables');
  return token;
}
