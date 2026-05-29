export interface OutputChannel {

    readonly name: string;

    append(value: string): void;

    appendLine(value: string): void;

    clear(): void;

    replace(value: string): void;

    hide(): void;

    show(preserveFocus?: boolean): void;
}