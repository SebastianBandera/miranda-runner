import { ChildProcessWithoutNullStreams, spawn } from 'child_process';

import * as path from 'path';

import { ExtensionInterface } from "../../interface/ExtensionInterface";
import { ExtensionStatus } from "../../interface/ExtensionStatus";

export class ContainerService {
    
    private readonly containerName = 'vs-code-miranda-runner-temp';

    private readonly extensionInterface: ExtensionInterface;
    private readonly extensionStatus: ExtensionStatus;

    private containerId: string | null;
    private mirandaProcess: ChildProcessWithoutNullStreams | null;

    constructor(extensionInterface: ExtensionInterface, extensionStatus: ExtensionStatus) {
        this.extensionInterface = extensionInterface;
        this.extensionStatus = extensionStatus;
        this.containerId = null;
        this.mirandaProcess = null;
    }

    public async startMirandaSession(): Promise<boolean> {
        if (this.mirandaProcess) {
            this.extensionInterface.outputChannel.appendLine(
                'Miranda session already started.'
            );

            return true;
        }

        return new Promise(
            (resolve) => {

                const args = [
                    'exec',
                    '-i',
                    this.containerName,
                    '/app/miranda/mira'
                ];

                this.extensionInterface.outputChannel.appendLine(
                    '> docker ' + args.join(' ')
                );

                this.mirandaProcess =
                    spawn(
                        'docker',
                        args
                    );

                this.mirandaProcess.stdout.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(
                            data.toString()
                        );
                    }
                );

                this.mirandaProcess.stderr.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(
                            data.toString()
                        );
                    }
                );

                this.mirandaProcess.on(
                    'close',
                    (code) => {
                        this.extensionInterface.outputChannel.appendLine(
                            'Miranda session closed with code ' + code
                        );

                        this.mirandaProcess = null;
                    }
                );

                this.mirandaProcess.on(
                    'error',
                    (error) => {
                        this.extensionInterface.outputChannel.appendLine(
                            '[Error] Failed to start Miranda session.'
                        );

                        this.extensionInterface.outputChannel.appendLine(
                            String(error)
                        );

                        this.mirandaProcess = null;
                    }
                );

                this.extensionInterface.outputChannel.appendLine(
                    'Miranda session started successfully.'
                );

                resolve(true);
            }
        );
    }

    public async resetMirandaSession(): Promise<void> {
        if (!this.mirandaProcess) {
            this.extensionInterface.outputChannel.appendLine(
                'No Miranda session to reset.'
            );

            return;
        }

        this.extensionInterface.outputChannel.appendLine('Resetting Miranda session...');

        this.mirandaProcess.kill();
        this.mirandaProcess = null;

        this.extensionInterface.outputChannel.appendLine('Miranda session reset.');
    }

    public async executeMirandaExpression(expression: string): Promise<boolean> {
        return this.sendCommand(expression, 0, true);
    }
    
    public async loadScript(): Promise<boolean> {
        return this.sendCommand('/f /app/code/script.m', 1000, false);
    }

    public async sendCommand(command: string, inactivityMs: number, resolveOnFirstData: boolean): Promise<boolean> {
        if (!this.mirandaProcess) {
            this.extensionInterface.outputChannel.appendLine(
                'Miranda session not started.'
            );

            return false;
        }

        return new Promise(
            (resolve) => {
                let timer: NodeJS.Timeout | undefined;

                const finish = () => {
                    if (timer) {
                        clearTimeout(timer);
                    }

                    this.mirandaProcess?.stdout.off(
                        'data',
                        onData
                    );

                    resolve(true);
                };
                
                const onData = (data: Buffer) => {
                    if (resolveOnFirstData) {
                        finish();
                        return;
                    }

                    if (timer) {
                        clearTimeout(timer);
                    }

                    timer = setTimeout(
                        finish,
                        inactivityMs
                    );
                };

                this.mirandaProcess?.stdout.on(
                    'data',
                    onData
                );

                this.extensionInterface.outputChannel.appendLine(
                    '> ' + command
                );

                this.mirandaProcess?.stdin.write(
                    command + '\n'
                );

                if (!resolveOnFirstData) {
                    timer = setTimeout(finish, inactivityMs);
                }
            }
        );
    }

    async start(): Promise<boolean> {
        this.extensionInterface.outputChannel.appendLine('Starting Miranda Runner container...');

        const removeResult = await this.removeContainerIfExists();

        if (!removeResult) {
            this.extensionInterface.outputChannel.appendLine('The container found could not be removed, so a clean start could not be started.');
            return false;
        }

        return new Promise(
            (resolve) => {
                const args = [
                    'run',
                    '-dit',
                    '--name',
                    this.containerName,
                    this.extensionStatus.imageName
                ];

                this.extensionInterface.outputChannel.appendLine(
                    '> docker ' + args.join(' ')
                );

                const process = spawn(
                    'docker',
                    args
                );

                let stdoutBuffer = '';

                process.stdout.on(
                    'data',
                    (data) => {
                        const text = data.toString();
                        stdoutBuffer += text;
                        this.extensionInterface.outputChannel.appendLine(text);
                    }
                );

                process.stderr.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(data.toString());
                    }
                );

                process.on(
                    'close',
                    (code) => {
                        if (code !== 0) {
                            const msg = 'Failed to start Miranda container.';
                            this.extensionInterface.outputChannel.appendLine(msg);
                            this.extensionInterface.window.showError(msg);

                            resolve(false);
                            return;
                        }

                        this.containerId = stdoutBuffer.trim();

                        this.extensionInterface.outputChannel.appendLine(
                            'Container ID: ' +
                            this.containerId
                        );

                        this.extensionInterface.outputChannel.appendLine('Miranda container started successfully.');

                        resolve(true);
                    }
                );
            }
        );
    }

    public async removeContainerIfExists(): Promise<boolean> {
        return new Promise(
            (resolve) => {
                const args = [
                    'rm',
                    '-f',
                    this.containerName
                ];

                const process = spawn(
                    'docker',
                    args
                );

                process.on(
                    'close',
                    () => {
                        resolve(true);
                    }
                );

                process.on(
                    'error',
                    () => {
                        resolve(false);
                    }
                );

                process.on(
                    'close',
                    (code) => {
                        this.extensionInterface.outputChannel.appendLine(
                            'docker rm finished with code ' + code
                        );
                        resolve(code === 0);
                    }
                );

                process.on(
                    'error',
                    (error) => {
                        this.extensionInterface.outputChannel.appendLine(
                            '[Error] Failed to execute docker rm.'
                        );
                        this.extensionInterface.outputChannel.appendLine(
                            String(error)
                        );

                        resolve(false);
                    }
                );
            }
        );
    }

    public async copyFileToCodeFolder(localFile: string): Promise<boolean> {
        if (!this.containerId) {
            this.extensionInterface.outputChannel.appendLine('Container ID not available.');

            return false;
        }

        const normalizedFile = path.normalize(localFile);
        const safeFileName = path.basename(normalizedFile);
        const targetPath = `${this.containerId}:/app/code/${safeFileName}`;

        return new Promise(
            (resolve) => {
                const args = [
                    'cp',
                    normalizedFile,
                    targetPath
                ];

                this.extensionInterface.outputChannel.appendLine(
                    '> docker ' + args.join(' ')
                );

                const process =
                    spawn(
                        'docker',
                        args
                    );

                process.stdout.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(
                            data.toString()
                        );
                    }
                );

                process.stderr.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(
                            data.toString()
                        );
                    }
                );

                process.on(
                    'close',
                    (code) => {
                        if (code !== 0) {
                            this.extensionInterface.outputChannel.appendLine(
                                'Failed to copy file to container.'
                            );

                            resolve(false);

                            return;
                        }

                        this.extensionInterface.outputChannel.appendLine(
                            'File copied successfully to /app/code/' +
                            safeFileName
                        );

                        resolve(true);
                    }
                );

                process.on(
                    'error',
                    (error) => {

                        this.extensionInterface.outputChannel.appendLine(
                            '[Error] Failed to execute docker cp.'
                        );

                        this.extensionInterface.outputChannel.appendLine(
                            String(error)
                        );

                        resolve(false);
                    }
                );
            }
        );
    }
}