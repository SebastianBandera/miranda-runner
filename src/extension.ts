import * as vscode from 'vscode';
import { ExtensionMain } from './extension/services/ExtensionMain';
import { VsCodeOutputChannel } from './vscode/VsCodeOutputChannel';
import { VsCodeWindow } from './vscode/VsCodeWindow';
import { ExtensionInterface } from './interface/ExtensionInterface';
import { VsCodeCommands } from './vscode/VsCommands';

//VSCode
let vscodeOutput: vscode.OutputChannel;

//No VsCode
let extensionMain: ExtensionMain;
let outputChannel: VsCodeOutputChannel;
let window: VsCodeWindow;
let commands: VsCodeCommands;
let extensionInterface: ExtensionInterface;

//TODO: read from user config, with defaults to one option
let sourceTGZ: string = "mira-2066-src.tgz";

export async function activate(context: vscode.ExtensionContext): Promise<void> {
    preInit(context);
    loadStartupComponents(context);

    extensionMain = new ExtensionMain(extensionInterface);
    void extensionMain.activate();

    context.subscriptions.push(vscodeOutput);
}

function loadStartupComponents(context: vscode.ExtensionContext): void {
    vscodeOutput = vscode.window.createOutputChannel(
        context.extension.packageJSON.displayName
    );

    window = new VsCodeWindow();

    outputChannel = new VsCodeOutputChannel(vscodeOutput);

    commands = new VsCodeCommands(context);

    extensionInterface = {
        outputChannel: outputChannel,
        window: window,
        commands: commands,
        extensionPath: context.extensionPath
    };
}

function preInit(context: vscode.ExtensionContext): void {
    if (context.extensionMode !== vscode.ExtensionMode.Production) {
        vscode.window.showInformationMessage(
            context.extension.packageJSON.displayName + ' starts'
        );
    }
}

export async function deactivate(): Promise<void> {
    await extensionMain?.deactivate?.();
}