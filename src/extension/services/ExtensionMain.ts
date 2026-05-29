import { ExtensionInterface } from "../../interface/ExtensionInterface";
import { ExtensionStatus } from "../../interface/ExtensionStatus";
import { ContainerService } from "./ContainerService";
import { FileController } from "./FileController";
import { DockerCheckTask } from "./tasks/DockerCheckTask";
import { MirandaBaseImageBuildTask } from "./tasks/MirandaBaseImageBuildTask";
import { MirandaContainerStartTask } from "./tasks/MirandaContainerStartTask";
import { StatusTask } from "./tasks/StatusTask";
import { Task } from "./tasks/Task";

//TODO: read from user config, with defaults to one option
let sourceTGZ: string = "mira-2066-src.tgz";
let imageBase: string = "miranda-base";

const runCommand: string = "miranda.run";
const resetCommand: string = "miranda.reset";

export class ExtensionMain {

    private readonly extensionInterface: ExtensionInterface;
    private extensionStatus!: ExtensionStatus;

    private prevFileName?: string;

    constructor(extensionInterface: ExtensionInterface) {
        this.extensionInterface = extensionInterface;
    }

    public async activate(): Promise<void> {
        this.tryShowChannel();

        this.initExtensionStatus();

        this.extensionInterface.outputChannel.appendLine('starting...');

        this.registerCommands();

        const result: boolean = await this.initTasks();
        if(result) {
            this.okInit();
        } else {
            const msg: string = "Miranda Runner. Failed to start.";
            this.extensionInterface.outputChannel.appendLine(msg);
            this.extensionInterface.window.showError(msg);
        }
    }

    private okInit() {
        this.extensionStatus.ready = true;
        this.extensionStatus.status = "";
    }

    private registerCommands() {
        this.extensionInterface.commands.registerCommand(runCommand, this.runCommandAction.bind(this));
        this.extensionInterface.commands.registerCommand(resetCommand, this.resetCommandAction.bind(this));
    }

    private async runCommandAction(...args: any[]): Promise<void> {
        if(!this.extensionStatus.ready || !this.extensionStatus.containerService) {
            const msg: string = "Miranda Runner not ready. " + this.extensionStatus.status;
            this.extensionInterface.window.showError(msg);
            this.extensionInterface.outputChannel.appendLine(msg);
        } else {
            if(this.extensionStatus.running) {
                const msg: string = "Already running.";
                this.extensionInterface.window.showWarning(msg);
                this.extensionInterface.outputChannel.appendLine(msg);
                return;
            }
            this.extensionStatus.running = true;
            const { fileName, dirty } = this.extensionInterface.window.getActiveTextEditor();

            if(dirty) {
                const msg: string = "File is not saved. " + fileName;
                this.extensionInterface.window.showWarning(msg);
                this.extensionInterface.outputChannel.appendLine(msg);
                this.extensionStatus.running = false;
            } else if (!fileName) {
                const msg: string = 'No active editor found.';
                this.extensionInterface.window.showError(msg);
                this.extensionInterface.outputChannel.appendLine(msg);
                this.extensionStatus.running = false;
                return;
            } else if (!fileName.endsWith('main.mir') && !this.prevFileName) {
                const msg: string = 'Active file is not a main.mir file.';
                this.extensionInterface.window.showError(msg);
                this.extensionInterface.outputChannel.appendLine(msg);
                this.extensionStatus.running = false;
                return;
            } else if (!fileName.endsWith('main.mir') && this.prevFileName) {
                this.extensionStatus.fileController?.process(this.prevFileName);
                return;
            } else {
                this.prevFileName = fileName;

                await this.extensionStatus.fileController?.process(fileName);
            }
        }
    }

    private async resetCommandAction(...args: any[]): Promise<void> {
        await this.extensionStatus.containerService?.resetMirandaSession();
        this.extensionStatus.running = false;
    }

    private initExtensionStatus() {
        this.extensionStatus = new ExtensionStatus(sourceTGZ, imageBase);

        this.extensionStatus.containerService = new ContainerService(this.extensionInterface, this.extensionStatus);
        this.extensionStatus.fileController = new FileController(this.extensionInterface, this.extensionStatus);
    }
    
    private tryShowChannel(): void {
        //TODO: Check config to show or not
        this.extensionInterface.outputChannel.show();
    }

    private async initTasks(): Promise<boolean> {
        const initTasks: Task[] = this.getInitTask();

        if (!initTasks) {
            return true;
        }

        for (const task of initTasks) {
            if (!task.shouldRun()) {
                continue;
            }

            const success = await task.run();

            if (!success) {
                return false;
            }
        }

        return true;
    }

    private getInitTask(): Task[] {
        if(!this.extensionStatus.containerService) {
            return this.failInitTask();
        } else {
            return [
                new StatusTask(this.extensionStatus, (e)=>{e.ready=false; e.status='Step: Checking docker'}),
                new DockerCheckTask(this.extensionInterface),

                new StatusTask(this.extensionStatus, (e)=>{e.ready=false; e.status='Step: Creating base image for Miranda'}),
                new MirandaBaseImageBuildTask(this.extensionInterface, this.extensionStatus),
                
                new StatusTask(this.extensionStatus, (e)=>{e.ready=false; e.status='Step: Starting temporary container for Miranda'}),
                new MirandaContainerStartTask(this.extensionStatus.containerService),

                new StatusTask(this.extensionStatus, (e)=>{e.ready=true; e.status=''})
            ];
        }
    }

    private failInitTask(): Task[] {
        const msg: string = "Miranda Runner. Failed to start in 'getInitTask'.";
        this.extensionInterface.outputChannel.appendLine(msg);
        this.extensionInterface.window.showError(msg);
        return [new StatusTask(this.extensionStatus, (e)=>{e.ready=false; e.status="Error in 'getInitTask'"})]
    }
    
    public async deactivate(): Promise<void> {
        if(this.extensionStatus.containerService) {
            await this.extensionStatus.containerService.removeContainerIfExists();
        }
    }
}

