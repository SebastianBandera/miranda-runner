import { ContainerService } from "../extension/services/ContainerService";
import { FileController } from "../extension/services/FileController";

export class ExtensionStatus {

    private _sourceTGZ: string;
    private _imageName: string;
    private _ready: boolean;
    private _status: string;
    private _running: boolean;
    private _containerService: ContainerService | null;
    private _fileController: FileController | null;

    constructor(sourceTGZ: string, imageName: string) {
        this._sourceTGZ = sourceTGZ;
        this._imageName = imageName;
        this._ready = false;
        this._status = "";
        this._running = false;
        this._containerService = null;
        this._fileController = null;
    }

    public get sourceTGZ(): string {
        return this._sourceTGZ;
    }
    public set sourceTGZ(value: string) {
        this._sourceTGZ = value;
    }
    public get imageName(): string {
        return this._imageName;
    }
    public set imageName(value: string) {
        this._imageName = value;
    }
    public get ready(): boolean {
        return this._ready;
    }
    public set ready(value: boolean) {
        this._ready = value;
    }
    public get status(): string {
        return this._status;
    }
    public set status(value: string) {
        this._status = value;
    }
    public get containerService(): ContainerService | null {
        return this._containerService;
    }
    public getContainerService(): ContainerService {
        if (!this._containerService) {
            throw new Error('ContainerService not initialized.');
        }
        return this._containerService;
    }
    public set containerService(value: ContainerService | null) {
        this._containerService = value;
    }
    public get fileController(): FileController | null {
        return this._fileController;
    }
    public getFileController(): FileController {
        if (!this._fileController) {
            throw new Error('FileController not initialized.');
        }
        return this._fileController;
    }
    public set fileController(value: FileController | null) {
        this._fileController = value;
    }
    public get running(): boolean {
        return this._running;
    }
    public set running(value: boolean) {
        this._running = value;
    }
}