'use strict';
const path = require('node:path');
const fs = require('node:fs/promises');

async function chooseFolder(vscode) {
  const folders = vscode.workspace.workspaceFolders || [];
  const active = vscode.window.activeTextEditor?.document.uri;
  const match = active && vscode.workspace.getWorkspaceFolder(active);
  if (match) return match;
  if (folders.length === 1) return folders[0];
  if (folders.length > 1) return vscode.window.showWorkspaceFolderPick();
}

async function projectRoot(folder, active, exists = async p => {
  try { return (await fs.stat(p)).isFile(); } catch { return false; }
}) {
  const base = path.resolve(folder.uri.fsPath);
  let current = active?.scheme === 'file' ? path.dirname(path.resolve(active.fsPath)) : base;
  const within = p => {
    const rel = path.relative(base, p);
    return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
  };
  if (!within(current)) current = base;
  while (within(current)) {
    if (await exists(path.join(current, 'package.blood'))) return current;
    if (current === base) break;
    current = path.dirname(current);
  }
  return base;
}
function executable(vscode) {
  const bin = vscode.workspace.getConfiguration('blood').get('path', 'blood');
  if (typeof bin !== 'string' || !bin.trim() || bin.includes('\0')) throw new Error('Set a valid blood.path.');
  return bin;
}
function createController(vscode, LanguageClient) {
  let client;
  let queue = Promise.resolve();
  let disposed = false;
  let serverKey;
  async function stop() {
    const old = client;
    client = undefined;
    serverKey = undefined;
    if (old) await old.stop();
  }
  async function refresh() {
    if (disposed || !vscode.workspace.isTrusted || !vscode.workspace.workspaceFolders?.length ||
        !vscode.workspace.getConfiguration('blood').get('lsp.enabled', true)) {
      await stop();
      return;
    }
    const bin = executable(vscode);
    if (client && serverKey === bin) return;
    await stop();
    const next = new LanguageClient('blood', 'Blood', { command: bin, args: ['lsp'] },
      { documentSelector: [{ scheme: 'file', language: 'blood' }] });
    client = next;
    serverKey = bin;
    try { await next.start(); } catch (e) {
      try { await stop(); } catch { /* client may not have started */ }
      vscode.window.showWarningMessage('Blood language server did not start: ' + e.message);
    }
  }
  function schedule() {
    queue = queue.catch(() => {}).then(refresh).catch(e => {
      vscode.window.showWarningMessage('Blood language server: ' + e.message);
    });
    return queue;
  }
  async function command(cmd) {
    if (!['check','test','run','lint','build'].includes(cmd)) throw new Error('Unsupported command');
    if (!vscode.workspace.isTrusted) return vscode.window.showWarningMessage('Trust this workspace before running Blood.');
    const folder = await chooseFolder(vscode);
    if (!folder || folder.uri.scheme !== 'file') return vscode.window.showWarningMessage('Open or select a local Blood project folder.');
    if (!vscode.workspace.isTrusted) return;
    try {
      const cwd = await projectRoot(folder, vscode.window.activeTextEditor?.document.uri);
      if (!vscode.workspace.isTrusted) return;
      const task = new vscode.Task({ type: 'blood', command: cmd }, folder, cmd, 'blood',
        new vscode.ProcessExecution(executable(vscode), [cmd], { cwd }));
      return await vscode.tasks.executeTask(task);
    } catch (e) { return vscode.window.showWarningMessage('Blood command failed: ' + e.message); }
  }
  function activate(ctx) {
    for (const cmd of ['check','test','run','lint','build']) {
      ctx.subscriptions.push(vscode.commands.registerCommand('blood.' + cmd, () => command(cmd)));
    }
    ctx.subscriptions.push(vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('blood')) void schedule();
    }));
    ctx.subscriptions.push(vscode.workspace.onDidGrantWorkspaceTrust(() => { void schedule(); }));
    ctx.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => { void schedule(); }));
    return schedule();
  }
  async function dispose() { disposed = true; await queue; await stop(); }
  return { activate, command, dispose, refresh: schedule };
}
module.exports = { chooseFolder, projectRoot, createController };
