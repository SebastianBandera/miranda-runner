import { Commands } from './Commands';
import { OutputChannel } from './OutputChannel';
import { Window } from './Window';

export interface ExtensionInterface {

    outputChannel: OutputChannel;

    window: Window;

    commands: Commands;

    extensionPath: string;
}