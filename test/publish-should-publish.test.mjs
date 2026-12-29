import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { shouldPublish } from '../scripts/should-publish.mjs';

const testDirectory = dirname(fileURLToPath(import.meta.url));
const scriptPath = join(testDirectory, '..', 'scripts', 'should-publish.mjs');
const baseManifest = { manifest_version: 3, name: 'JZB Decoder', permissions: [], version: '1.2.3' };

// Git hooks export GIT_DIR and related variables. Without removing them, the git commands below would act
// on the repository running the hook instead of the temporary one.
function isolatedEnvironment(values = {}) {
  const environment = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))
  );

  return { ...environment, ...values };
}

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', env: isolatedEnvironment() }).trim();
}

function commitFile(root, file, content, message) {
  writeFileSync(join(root, file), content);
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', message);
}

// Builds a repository whose main branch holds the base commit, then lets the test simulate pull requests.
function withRepository(run) {
  const localThis = { root: mkdtempSync(join(tmpdir(), 'should-publish-')) };

  try {
    git(localThis.root, 'init', '--quiet');
    git(localThis.root, 'config', 'user.email', 'test@example.com');
    git(localThis.root, 'config', 'user.name', 'Test');
    git(localThis.root, 'config', 'commit.gpgsign', 'false');
    git(localThis.root, 'branch', '-M', 'main');
    writeFileSync(join(localThis.root, 'manifest.json'), `${JSON.stringify(baseManifest)}\n`);
    writeFileSync(join(localThis.root, 'README.md'), 'one\n');
    writeFileSync(join(localThis.root, 'panel.js'), 'v1\n');
    git(localThis.root, 'add', '.');
    git(localThis.root, 'commit', '--quiet', '-m', 'base');

    return run(localThis.root);
  } finally {
    rmSync(localThis.root, { recursive: true, force: true });
  }
}

// Commits one change to main and returns the revisions before and after it, as a push event reports them.
function pushCommit(root, file, content) {
  const baseSha = git(root, 'rev-parse', 'HEAD');

  commitFile(root, file, content, 'push');

  return { baseSha, headSha: git(root, 'rev-parse', 'HEAD') };
}

function runCli(root, { baseSha, headSha }, extraEnv = {}) {
  return execFileSync(process.execPath, [scriptPath], {
    cwd: root,
    encoding: 'utf8',
    stdio: 'pipe',
    env: isolatedEnvironment({ BASE_SHA: baseSha, HEAD_SHA: headSha, ...extraEnv })
  });
}

describe('shouldPublish', () => {
  it('publishes when a shipped file or directory changed', () => {
    const localThis = {
      files: [['panel.js'], ['icons/icon16.png'], ['design-system/tokens.css'], ['devtools.html']]
    };

    for (const changedFiles of localThis.files) {
      expect(shouldPublish({ changedFiles, baseManifest, headManifest: baseManifest })).toBe(true);
    }
  });

  it('skips docs, tests, tooling, and version-only manifest changes', () => {
    const localThis = {
      changedFiles: ['README.md', 'CHANGELOG.md', 'package.json', 'test/jzb.test.js', 'manifest.json'],
      headManifest: { ...baseManifest, version: '1.2.4' }
    };

    expect(
      shouldPublish({
        changedFiles: localThis.changedFiles,
        baseManifest,
        headManifest: localThis.headManifest
      })
    ).toBe(false);
  });

  it('publishes when the manifest changes beyond its version', () => {
    const localThis = {
      headManifest: { ...baseManifest, permissions: ['storage'], version: '1.2.4' }
    };

    expect(
      shouldPublish({
        changedFiles: ['manifest.json'],
        baseManifest,
        headManifest: localThis.headManifest
      })
    ).toBe(true);
  });

  it('skips when the manifest is not in the changed files', () => {
    expect(shouldPublish({ changedFiles: ['README.md'], baseManifest, headManifest: baseManifest })).toBe(false);
  });
});

describe('should-publish CLI', () => {
  it('writes publish=false for a docs-only change', () => {
    const localThis = { output: undefined };

    localThis.output = withRepository((root) => {
      const pushed = pushCommit(root, 'README.md', 'two\n');
      writeFileSync(join(root, 'out'), '');

      const stdout = runCli(root, pushed, { GITHUB_OUTPUT: join(root, 'out') });

      return { stdout, file: readFileSync(join(root, 'out'), 'utf8') };
    });

    expect(localThis.output.stdout).toContain('::notice::');
    expect(localThis.output.file).toBe('publish=false\n');
  });

  it('writes publish=true when a runtime file changed', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => runCli(root, pushCommit(root, 'panel.js', 'v2\n')));

    expect(localThis.stdout).toBe('publish=true\n');
  });

  it('checks every commit in the push, not only the last one', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => {
      const { baseSha } = pushCommit(root, 'panel.js', 'v2\n');
      const { headSha } = pushCommit(root, 'README.md', 'two\n');

      return runCli(root, { baseSha, headSha });
    });

    expect(localThis.stdout).toBe('publish=true\n');
  });

  it('publishes when a push changes the manifest beyond its version', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => {
      const changed = { ...baseManifest, permissions: ['storage'], version: '1.2.4' };
      const { baseSha } = pushCommit(root, 'manifest.json', `${JSON.stringify(changed)}\n`);
      const { headSha } = pushCommit(root, 'README.md', 'two\n');

      return runCli(root, { baseSha, headSha });
    });

    expect(localThis.stdout).toBe('publish=true\n');
  });

  it('skips a push that only bumps the manifest version', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => {
      const bumped = { ...baseManifest, version: '1.2.4' };

      return runCli(root, pushCommit(root, 'manifest.json', `${JSON.stringify(bumped)}\n`));
    });

    expect(localThis.stdout).toContain('publish=false\n');
  });

  it('ignores commits that reached main after the push', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => {
      const pushed = pushCommit(root, 'README.md', 'two\n');

      pushCommit(root, 'panel.js', 'v2\n');

      return runCli(root, pushed);
    });

    expect(localThis.stdout).toContain('publish=false\n');
  });

  it('publishes when a shipped file is moved out of the package', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => {
      const baseSha = git(root, 'rev-parse', 'HEAD');

      git(root, 'mv', 'panel.js', 'moved.js');
      git(root, 'commit', '--quiet', '-m', 'move');

      return runCli(root, { baseSha, headSha: git(root, 'rev-parse', 'HEAD') });
    });

    expect(localThis.stdout).toBe('publish=true\n');
  });

  it('fails instead of skipping when the previous revision is unknown', () => {
    withRepository((root) => {
      const headSha = git(root, 'rev-parse', 'HEAD');

      expect(() => runCli(root, { baseSha: '0'.repeat(40), headSha })).toThrow('bad object');
    });
  });

  it('publishes a push that reverts a shipped file to its older state', () => {
    const localThis = { stdout: undefined };

    localThis.stdout = withRepository((root) => {
      commitFile(root, 'panel.js', 'v2\n', 'runtime change');

      return runCli(root, pushCommit(root, 'panel.js', 'v1\n'));
    });

    expect(localThis.stdout).toBe('publish=true\n');
  });

  it('requires both revisions', () => {
    const localThis = { stderr: undefined };

    try {
      execFileSync(process.execPath, [scriptPath], {
        encoding: 'utf8',
        stdio: 'pipe',
        env: isolatedEnvironment({ BASE_SHA: '', HEAD_SHA: '' })
      });
    } catch (error) {
      localThis.stderr = error.stderr.toString();
    }

    expect(localThis.stderr).toContain('BASE_SHA and HEAD_SHA are required');
  });
});
