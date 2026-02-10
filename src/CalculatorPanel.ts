import * as vscode from 'vscode';

interface Device {
    name: string;
    width: number;
    isCustom?: boolean;
}

export class CalculatorPanel {
    public static currentPanel: CalculatorPanel | undefined;
    public static readonly viewType = 'mmCalculator';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _disposables: vscode.Disposable[] = [];

    // Default Devices (Hardcoded as requested)
    private readonly _defaultDevices: Device[] = [
        { name: 'Mobile portrait (320px)', width: 320 },
        { name: 'Mobile portrait (375px)', width: 375 },
        { name: 'Mobile portrait (414px)', width: 414 },
        { name: 'Tablet portrait (768px)', width: 768 },
        { name: 'Tablet landscape (1024px)', width: 1024 },
        { name: 'Desktop small (1280px)', width: 1280 },
        { name: 'Desktop medium (1440px)', width: 1440 },
        { name: 'Desktop large (1920px)', width: 1920 },
    ];

    public static createOrShow(extensionUri: vscode.Uri) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        if (CalculatorPanel.currentPanel) {
            CalculatorPanel.currentPanel._panel.reveal(column);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            CalculatorPanel.viewType,
            'MM Calculator',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [extensionUri],
                retainContextWhenHidden: true
            }
        );

        CalculatorPanel.currentPanel = new CalculatorPanel(panel, extensionUri);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._extensionUri = extensionUri;

        this._panel.webview.html = this._getHtmlForWebview();

        this.updateSettings();

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        this._panel.webview.onDidReceiveMessage(message => {
            switch (message.command) {
                case 'copy':
                    vscode.env.clipboard.writeText(message.text);
                    vscode.window.showInformationMessage(`Copied CSS to clipboard!`);
                    return;
                case 'alert':
                    vscode.window.showErrorMessage(message.text);
                    return;
            }
        }, null, this._disposables);
    }

    public updateSettings() {
        const config = vscode.workspace.getConfiguration('mmCalculator');
        const customDevices = config.get<Device[]>('customDevices') || [];

        this._panel.webview.postMessage({
            command: 'updateDevices',
            defaults: this._defaultDevices,
            customs: customDevices
        });
    }

    public dispose() {
        CalculatorPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) x.dispose();
        }
    }

    private _getHtmlForWebview() {
        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>MM Calculator</title>
                <style>
                    :root {
                        --bg-color: var(--vscode-editor-background);
                        --fg-color: var(--vscode-editor-foreground);
                        --input-bg: var(--vscode-input-background);
                        --input-fg: var(--vscode-input-foreground);
                        --border: var(--vscode-focusBorder);
                        --button-bg: var(--vscode-button-background);
                        --button-fg: var(--vscode-button-foreground);
                        --button-hover: var(--vscode-button-hoverBackground);
                    }
                    body {
                        background-color: var(--bg-color);
                        color: var(--fg-color);
                        font-family: var(--vscode-font-family);
                        padding: 20px;
                        display: flex; flex-direction: column; gap: 20px;
                        max-width: 500px; margin: 0 auto;
                    }
                    h2 { border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 10px; margin-top: 0; }
                    
                    .control { display: flex; flex-direction: column; gap: 5px; margin-bottom: 15px; }
                    label { font-size: 12px; font-weight: 600; opacity: 0.9; }
                    
                    select, input {
                        background: var(--input-bg);
                        color: var(--input-fg);
                        border: 1px solid var(--vscode-input-border);
                        padding: 8px; font-family: inherit; font-size: 13px; outline: none;
                        border-radius: 2px;
                    }
                    select:focus, input:focus { border-color: var(--border); }

                    .result-box {
                        background: var(--vscode-sideBar-background);
                        padding: 20px;
                        border-radius: 4px;
                        border: 1px solid var(--vscode-panel-border);
                        text-align: center;
                        margin-top: 10px;
                    }
                    .result-value {
                        font-size: 32px; font-weight: bold; color: var(--vscode-textLink-foreground);
                        display: block; margin: 10px 0;
                    }
                    
                    .code-preview {
                        background: rgba(0,0,0,0.2);
                        padding: 10px;
                        font-family: 'Consolas', 'Courier New', monospace;
                        font-size: 11px;
                        color: #ce9178; /* CSS String Color style */
                        border-radius: 4px;
                        margin: 15px 0;
                        word-break: break-all;
                        user-select: all;
                        border: 1px solid var(--vscode-input-border);
                        text-align: left;
                    }

                    button {
                        background: var(--button-bg); color: var(--button-fg);
                        border: none; padding: 10px; cursor: pointer;
                        font-size: 13px; border-radius: 2px; width: 100%;
                        display: flex; align-items: center; justify-content: center; gap: 8px;
                    }
                    button:hover { background: var(--button-hover); }
                    
                    .grid-preview {
                        display: flex; gap: 4px; margin-top: 15px; height: 10px;
                        justify-content: center; opacity: 0.5;
                    }
                    .grid-item { background: var(--fg-color); height: 100%; flex: 1; border-radius: 1px;}
                </style>
            </head>
            <body>
                <h2>MM Calculator (Grid Card)</h2>

                <div class="control">
                    <label>Device / Viewport</label>
                    <select id="deviceSelect"></select>
                </div>

                <div class="control">
                    <label>Columns (Grid)</label>
                    <input type="number" id="columns" value="2" min="1">
                </div>

                <div class="control">
                    <label>Gap (px)</label>
                    <input type="number" id="gap" value="16" min="0">
                </div>

                <div class="control">
                    <label>Total Padding Container (px)</label>
                    <input type="number" id="padding" value="32" min="0" placeholder="Left + Right Padding">
                </div>

                <div class="result-box">
                    <span style="font-size:12px">Calculated Width:</span>
                    <span id="result" class="result-value">0px</span>
                    
                    <div id="cssCode" class="code-preview">
                        grid-template-columns: repeat(auto-fit, minmax(0px, 1fr));
                    </div>
                    
                    <button id="btnCopy">
                        <span>Copy CSS Code</span>
                    </button>
                    
                    <div id="gridPreview" class="grid-preview"></div>
                </div>

                <script>
                    const vscode = acquireVsCodeApi();
                    
                    const deviceSelect = document.getElementById('deviceSelect');
                    const colInput = document.getElementById('columns');
                    const gapInput = document.getElementById('gap');
                    const padInput = document.getElementById('padding');
                    const resultEl = document.getElementById('result');
                    const codeEl = document.getElementById('cssCode');
                    const btnCopy = document.getElementById('btnCopy');
                    const gridPreview = document.getElementById('gridPreview');

                    let currentDevices = [];

                    window.addEventListener('message', event => {
                        const message = event.data;
                        if (message.command === 'updateDevices') {
                            renderDevices(message.defaults, message.customs);
                            calculate();
                        }
                    });

                    function renderDevices(defaults, customs) {
                        const selectedValue = deviceSelect.value;
                        deviceSelect.innerHTML = '';

                        const grpDef = document.createElement('optgroup');
                        grpDef.label = "Standard Devices";
                        defaults.forEach(d => {
                            const opt = document.createElement('option');
                            opt.value = d.width;
                            opt.text = d.name;
                            grpDef.appendChild(opt);
                        });
                        deviceSelect.appendChild(grpDef);

                        if (customs && customs.length > 0) {
                            const grpCust = document.createElement('optgroup');
                            grpCust.label = "Custom Devices (Settings)";
                            customs.forEach(d => {
                                const opt = document.createElement('option');
                                opt.value = d.width;
                                opt.text = \`\${d.name} (\${d.width}px)\`;
                                grpCust.appendChild(opt);
                            });
                            deviceSelect.appendChild(grpCust);
                        }

                        if (selectedValue) {
                            deviceSelect.value = selectedValue;
                        } else {
                            deviceSelect.value = "375"; 
                        }
                    }

                    function calculate() {
                        const viewport = parseFloat(deviceSelect.value) || 0;
                        const cols = parseInt(colInput.value) || 1;
                        const gap = parseFloat(gapInput.value) || 0;
                        const padding = parseFloat(padInput.value) || 0;

                        if (cols < 1) return;

                        const totalGap = gap * (cols - 1);
                        const availableSpace = viewport - padding - totalGap;
                        const cardWidth = availableSpace / cols;

                        const fixedWidth = cardWidth.toFixed(2);
                        const cleanWidth = parseFloat(fixedWidth);
                        
                        resultEl.innerText = cleanWidth + 'px';
                        
                        // CSS String Generation
                        const cssString = \`grid-template-columns: repeat(auto-fit, minmax(\${cleanWidth}px, 1fr));\`;
                        codeEl.innerText = cssString;

                        // Visual Preview Update
                        gridPreview.innerHTML = '';
                        for(let i=0; i<cols; i++) {
                            const div = document.createElement('div');
                            div.className = 'grid-item';
                            gridPreview.appendChild(div);
                        }
                        gridPreview.style.gap = (gap > 20 ? 10 : gap/2) + 'px';
                    }

                    deviceSelect.addEventListener('change', calculate);
                    colInput.addEventListener('input', calculate);
                    gapInput.addEventListener('input', calculate);
                    padInput.addEventListener('input', calculate);

                    btnCopy.addEventListener('click', () => {
                        const cssString = codeEl.innerText;
                        vscode.postMessage({
                            command: 'copy',
                            text: cssString
                        });
                    });

                </script>
            </body>
            </html>`;
    }
}
