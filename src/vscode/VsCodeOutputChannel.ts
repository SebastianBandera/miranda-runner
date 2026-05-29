import * as vscode from 'vscode';
import { OutputChannel } from '../interface/OutputChannel';
import { Disposable } from '../interface/Disposable';

export class VsCodeOutputChannel implements OutputChannel, Disposable {

    constructor(private readonly delegate: vscode.OutputChannel) {
        if (!delegate) {
            throw new Error('delegate is required');
        }
    }

    appendLine(value: string): void {
        this.delegate.appendLine?.(value);
    }

    append(value: string): void {
        this.delegate.append?.(value);
    }

    clear(): void {
        this.delegate.clear?.();
    }

    show(preserveFocus?: boolean): void {
        this.delegate.show?.(preserveFocus);
    }

    hide(): void {
        this.delegate.hide?.();
    }

    dispose(): void {
        this.delegate.dispose?.();
    }

    replace(value: string): void {
        this.delegate.replace?.(value);
    }

    get name(): string {
        return this.delegate.name ?? 'Unknown';
    }
}