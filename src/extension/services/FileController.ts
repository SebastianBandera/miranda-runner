import * as fs from 'fs';
import * as path from 'path';

import { ExtensionInterface } from "../../interface/ExtensionInterface";
import { ExtensionStatus } from "../../interface/ExtensionStatus";

export class FileController {
    private readonly extensionInterface: ExtensionInterface;
    private readonly extensionStatus: ExtensionStatus;

    constructor(extensionInterface: ExtensionInterface, extensionStatus: ExtensionStatus) {
        this.extensionInterface = extensionInterface;
        this.extensionStatus = extensionStatus;
    }

    public async process(activeFile: string): Promise<void> {
        this.extensionInterface.outputChannel.appendLine("process active file: " + activeFile);

        const processed: Set<string> = new Set<string>();
        const isMainFile: boolean = true;

        await this.processFileRecursive(
            activeFile,
            processed,
            isMainFile
        );

        await this.extensionStatus.getContainerService().startMirandaSession();

        await this.extensionStatus.getContainerService().loadScript();

        await this.executeMainFileExpressions(activeFile);

        this.extensionInterface.outputChannel.show();

        this.extensionStatus.running = false;
    }

    private async executeMainFileExpressions(activeFile: string): Promise<void> {
        const content = fs.readFileSync(activeFile, 'utf-8');
        const lines = content.split(/\r?\n/);

        this.extensionInterface.outputChannel.appendLine("Executing: " + activeFile)

        for (const line of lines) {
            const trimmedLine = line.trim();

            if (!trimmedLine) {
                continue;
            }

            if (trimmedLine.match(/^%include\s+"(.+?)"/)) {
                continue;
            }

            const executed = await this.extensionStatus.containerService?.executeMirandaExpression(trimmedLine);

            if (!executed) {
                this.extensionInterface.outputChannel.appendLine('[Error] Failed to execute expression: ' + trimmedLine);
                return;
            }
        }
    }

    private async processFileRecursive(filePath: string, processed: Set<string>, isMainFile: boolean = false): Promise<void> {
        const normalizedPath = path.normalize(filePath);

        if (processed.has(normalizedPath)) {
            return;
        }

        processed.add(normalizedPath);

        this.extensionInterface.outputChannel.appendLine('Processing file: ' + normalizedPath);

        let content;
        try {
            content = fs.readFileSync(normalizedPath, 'utf-8');
        } catch (error) {
            this.extensionInterface.outputChannel.appendLine(
                '[Error] Failed to read file: ' + normalizedPath
            );
            this.extensionInterface.outputChannel.appendLine(
                String(error)
            );

            throw error;
        }

        const lines = content.split(/\r?\n/);
        const transformedLines: string[] = [];

        for (const line of lines) {
            const includeMatch = line.match(/^%include\s+"(.+?)"/);

            if (includeMatch) {
                const includeFile = includeMatch[1];
                const includePath = path.resolve(path.dirname(normalizedPath), includeFile);

                await this.processFileRecursive(includePath, processed);

                const convertedInclude = includeFile.replace(/\.mir$/i,'.m');

                transformedLines.push(`%include "${convertedInclude}"`);

                continue;
            }

            if (!isMainFile) {
                transformedLines.push(line.replace(/\.mir\b/g, '.m'));
            }
        }

        const transformedContent = transformedLines.join('\n');

        let tempFile;
        if (isMainFile) {
            tempFile = this.createScriptMirandaFile(normalizedPath,transformedContent);

        } else {
            tempFile = this.createTempMirandaFile(normalizedPath,transformedContent);
        }

        const copied = await this.extensionStatus.getContainerService().copyFileToCodeFolder(tempFile);

        if (!copied) {
            throw new Error('Failed to copy file: ' + tempFile);
        }
    }

    private createScriptMirandaFile(originalFile: string, content: string): string {
        const sourceDir = path.dirname(originalFile);
        const outDir = path.join(sourceDir,'out');

        fs.mkdirSync(outDir, { recursive: true } );

        const tempFile = path.join(outDir,'script.m');

        fs.writeFileSync(tempFile,content,'utf-8');

        this.extensionInterface.outputChannel.appendLine('Generated script Miranda file: ' + tempFile);

        return tempFile;
    }

    private createTempMirandaFile(originalFile: string, content: string): string {
        const sourceDir = path.dirname(originalFile);
        const outDir = path.join(sourceDir, 'out');
        fs.mkdirSync(outDir, { recursive: true });
        const baseName = path.basename(originalFile, path.extname(originalFile));
        const tempFile = path.join(outDir, baseName + '.m');

        fs.writeFileSync(tempFile,content,'utf-8');

        this.extensionInterface.outputChannel.appendLine('Generated temporary Miranda file: ' + tempFile);

        return tempFile;
    }
}