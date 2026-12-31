'use strict';
const vscode = require('vscode');
const { LanguageClient } = require('vscode-languageclient/node');
const { createController } = require('./extension-core');
let controller;
exports.activate = async ctx => {
  controller = createController(vscode, LanguageClient);
  await controller.activate(ctx);
};
exports.deactivate = async () => { if (controller) await controller.dispose(); };
