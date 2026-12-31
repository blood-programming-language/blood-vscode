'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chooseFolder, projectRoot, createController } = require('../extension-core');
const path = require('node:path');
const fs = require('node:fs/promises');
const os = require('node:os');
const folder = p => ({ uri: { scheme: 'file', fsPath: p } });
function fake(folders = [folder('/work')]) {
  const calls = [], handlers = {}, config = { path: 'blood', 'lsp.enabled': true };
  const vscode = {
    workspace: { isTrusted: true, workspaceFolders: folders,
      getWorkspaceFolder: u => folders.find(f => u.fsPath.startsWith(f.uri.fsPath + '/')),
      getConfiguration: () => ({get:(k,d) => config[k] ?? d}),
      onDidChangeConfiguration: f => {handlers.config=f; return {};},
      onDidGrantWorkspaceTrust: f => {handlers.trust=f; return {};},
      onDidChangeWorkspaceFolders: f => {handlers.folders=f; return {};}
    },
    window: {showWorkspaceFolderPick: async()=>folders[1],showWarningMessage: m=>calls.push(['warning',m])},
    commands: {registerCommand:(n,f)=>{handlers[n]=f;return {};}},
    tasks: {executeTask: async t => {calls.push(['task',t]);return t;}},
    Task: class {constructor(...args){this.args=args;}},
    ProcessExecution: class {constructor(...args){this.args=args;}}
  };
  class Client {constructor(...args){calls.push(['client',args]);} async start(){calls.push(['start']);} async stop(){calls.push(['stop']);}}
  return {vscode,calls,config,handlers,client:Client};
}
test('active editor selects its workspace', async()=>{
  const a=fake([folder('/a'),folder('/b')]);
  a.vscode.window.activeTextEditor={document:{uri:{scheme:'file',fsPath:'/a/src/main.blood'}}};
  assert.equal((await chooseFolder(a.vscode)).uri.fsPath,'/a');
});
test('ambiguous workspace prompts', async()=>{const a=fake([folder('/a'),folder('/b')]);assert.equal((await chooseFolder(a.vscode)).uri.fsPath,'/b');});
test('nearest package, never searches parent outside workspace', async()=>{
  const f=folder('/work');
  assert.equal(await projectRoot(f,{scheme:'file',fsPath:'/work/sub/src/a.blood'},async p=>p==='/work/sub/package.blood'),'/work/sub');
  const visited=[];
  assert.equal(await projectRoot(f,{scheme:'file',fsPath:'/outside/a.blood'},async p=>{visited.push(p);return false;}),'/work');
  assert.deepEqual(visited,['/work/package.blood']);
});
test('untrusted workspace starts neither commands nor LSP', async()=>{
  const a=fake();a.vscode.workspace.isTrusted=false;
  const c=createController(a.vscode,a.client);await c.activate({subscriptions:[]});await c.command('run');
  assert.equal(a.calls.filter(x=>x[0]==='start'||x[0]==='task').length,0);await c.dispose();
});
test('task uses configured executable, argv and package cwd',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'blood-vscode-'));
  try{await fs.mkdir(path.join(root,'nested'));await fs.writeFile(path.join(root,'nested','package.blood'),'');
    const a=fake([folder(root)]);a.config.path='/usr/local/bin/blood tool';
    a.vscode.window.activeTextEditor={document:{uri:{scheme:'file',fsPath:path.join(root,'nested','main.blood')}}};
    const c=createController(a.vscode,a.client);const t=await c.command('test');
    assert.deepEqual(t.args[4].args,[a.config.path,['test'],{cwd:path.join(root,'nested')}]);await c.dispose();
  } finally{await fs.rm(root,{recursive:true,force:true});}
});
test('LSP restart on executable change and stops when disabled',async()=>{
  const a=fake(),c=createController(a.vscode,a.client);
  await c.activate({subscriptions:[]});await c.refresh();a.config.path='/opt/blood';await c.refresh();
  a.config['lsp.enabled']=false;await c.refresh();await c.dispose();
  assert.equal(a.calls.filter(x=>x[0]==='start').length,2);
  assert.equal(a.calls.filter(x=>x[0]==='stop').length,2);
});
test('lint and build use fixed argument lists',async()=>{
 const a=fake(),c=createController(a.vscode,a.client);
 for(const cmd of ['lint','build']) {const t=await c.command(cmd);assert.deepEqual(t.args[4].args,['blood',[cmd],{cwd:'/work'}]);}
 await c.dispose();
});
