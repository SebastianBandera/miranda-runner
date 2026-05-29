import * as vscode from 'vscode';
import { Commands } from '../interface/Commands';

export class VsCodeCommands implements Commands {

    private readonly context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    registerCommand(command: string, callback: (...args: any[]) => any): void {
        const disposable = vscode.commands.registerCommand(command, callback);

        this.context.subscriptions.push(disposable);
    }
}