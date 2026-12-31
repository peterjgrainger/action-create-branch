import { createBranch } from '../src/create-branch'
import { readFileSync } from 'fs';

describe('Create a branch based on the input', () => {
  process.env.GITHUB_TOKEN = 'token'

  let branch = 'release-v1';
  let sha = 'ffac537e6cbbf934b08745a378932722df287a53';
  let contextMock = JSON.parse(readFileSync('__tests__/context.json', 'utf8'));
  let githubMock = jest.fn();
  let octokitMock = {
    rest: {
      git: {
        createRef: jest.fn()
      }
    }
  };

  beforeEach(() => {
    jest.resetAllMocks();
    githubMock.mockImplementation(() => octokitMock);
    process.env.GITHUB_TOKEN = 'token';
  });

  it('Creates a new branch if not already there', async () => {
    octokitMock.rest.git.createRef.mockResolvedValue({ data: { ref: `refs/heads/${branch}` } });
    const created = await createBranch(githubMock, contextMock, branch);
    expect(octokitMock.rest.git.createRef).toHaveBeenCalledWith(expect.objectContaining({
      ref: `refs/heads/${branch}`,
      sha: 'ebb4992dc72451c1c6c99e1cce9d741ec0b5b7d7',
    }));
    expect(created).toBe(true);
  });

  it('Creates a new branch from a given commit SHA', async () => {
    octokitMock.rest.git.createRef.mockResolvedValue({ data: { ref: `refs/heads/${branch}` } });
    const created = await createBranch(githubMock, contextMock, branch, sha);
    expect(octokitMock.rest.git.createRef).toHaveBeenCalledWith(expect.objectContaining({
      ref: `refs/heads/${branch}`,
      sha,
    }));
    expect(created).toBe(true);
  });

  it('Creates the branch in the given repository', async () => {
    octokitMock.rest.git.createRef.mockResolvedValue({ data: { ref: `refs/heads/${branch}` } });
    const created = await createBranch(githubMock, contextMock, branch, sha, 'other-owner/other-repo');
    expect(octokitMock.rest.git.createRef).toHaveBeenCalledWith(expect.objectContaining({
      owner: 'other-owner',
      repo: 'other-repo',
    }));
    expect(created).toBe(true);
  });

  it('Rejects a malformed repository', async () => {
    await expect(createBranch(githubMock, contextMock, branch, sha, 'bad')).rejects.toThrow(/Invalid repository/);
  });

  it('Replaces refs/heads in branch name', async () => {
    octokitMock.rest.git.createRef.mockResolvedValue({ data: { ref: `refs/heads/${branch}` } });
    const created = await createBranch(githubMock, contextMock, `refs/heads/${branch}`);
    expect(octokitMock.rest.git.createRef).toHaveBeenCalledWith(expect.objectContaining({
      ref: `refs/heads/${branch}`,
      sha: 'ebb4992dc72451c1c6c99e1cce9d741ec0b5b7d7',
    }));
    expect(created).toBe(true);
  });

  it('Returns false and swallows the error when the branch already exists', async () => {
    octokitMock.rest.git.createRef.mockRejectedValue(new ReferenceAlreadyExistsError());
    const created = await createBranch(githubMock, contextMock, branch);
    expect(created).toBe(false);
  });

  it('Recreates a branch that was renamed on the server (#397)', async () => {
    // When branch X has been renamed to Y, the create-ref API still creates
    // a fresh X (redirects only apply to reads). The action should surface
    // created: true.
    octokitMock.rest.git.createRef.mockResolvedValue({ data: { ref: `refs/heads/${branch}` } });
    const created = await createBranch(githubMock, contextMock, branch);
    expect(octokitMock.rest.git.createRef).toHaveBeenCalled();
    expect(created).toBe(true);
  });

  it('Propagates a 422 that is not an already-exists error', async () => {
    const other422 = new HttpError(422, 'Object does not exist');
    octokitMock.rest.git.createRef.mockRejectedValue(other422);
    await expect(createBranch(githubMock, contextMock, branch)).rejects.toBe(other422);
  });

  it('Propagates non-422 errors from createRef', async () => {
    const serverError = new HttpError(500, 'Server error');
    octokitMock.rest.git.createRef.mockRejectedValue(serverError);
    await expect(createBranch(githubMock, contextMock, branch)).rejects.toBe(serverError);
  });

  it('Fails if github token isn\'t defined', async () => {
    delete process.env.GITHUB_TOKEN;
    expect.assertions(1);
    try {
      await createBranch(githubMock, contextMock, branch);
    } catch (error) {
      expect(error).toEqual(new ReferenceError('No token defined in the environment variables'));
    }
  });
});

class HttpError extends Error {
  name = 'HttpError';
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

class ReferenceAlreadyExistsError extends HttpError {
  constructor() {
    super(422, 'Reference already exists');
  }
}
