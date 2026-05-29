import * as vscode from 'vscode';
import { Window } from '../interface/Window';

export class VsCodeWindow implements Window {

    showInfo(message: string): void {
        vscode.window.showInformationMessage(
            message
        );
    }

    showWarning(message: string): void {
        vscode.window.showWarningMessage(
            message
        );
    }

    showError(message: string): void {
        vscode.window.showErrorMessage(
            message
        );
    }

    getActiveTextEditor(): { fileName: string, dirty: boolean } {
        return {
            fileName:
                vscode.window.activeTextEditor
                    ?.document
                    ?.fileName ?? "",

            dirty:
                vscode.window.activeTextEditor
                    ?.document
                    ?.isDirty ?? false
        };
    }
    
}